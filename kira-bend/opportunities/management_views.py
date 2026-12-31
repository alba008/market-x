from django.db.models import Count, Q
from django.views.decorators.cache import never_cache
from accounts.authentication import VerifiedSessionAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from accounts.authentication import VerifiedJWTAuthentication

from .models import Opportunity, OpportunityInquiry, OpportunityPublicationEvent
from .management_serializers import (
    OpportunityCreateSerializer,
    OpportunityUpdateSerializer,
)


class IsManagementSuperuser(IsAdminUser):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.is_superuser
        )


@never_cache
@api_view(["GET"])
@authentication_classes([VerifiedJWTAuthentication, VerifiedSessionAuthentication])
@permission_classes([IsManagementSuperuser])
def management_overview(request):
    opportunity_counts = Opportunity.objects.aggregate(
        total=Count("id"),
        published=Count(
            "id",
            filter=Q(status=Opportunity.Status.PUBLISHED),
        ),
        draft=Count(
            "id",
            filter=Q(status=Opportunity.Status.DRAFT),
        ),
    )

    inquiry_counts = OpportunityInquiry.objects.aggregate(
        total=Count("id"),
        new=Count(
            "id",
            filter=Q(status=OpportunityInquiry.Status.NEW),
        ),
        under_review=Count(
            "id",
            filter=Q(status=OpportunityInquiry.Status.UNDER_REVIEW),
        ),
    )

    recent = (
        OpportunityInquiry.objects
        .select_related("opportunity")
        .order_by("-created_at")[:5]
    )

    recent_inquiries = [
        {
            "id": inquiry.pk,
            "name": inquiry.name,
            "organization": inquiry.organization,
            "opportunity_reference": inquiry.opportunity.reference,
            "opportunity_title": inquiry.opportunity.title,
            "status": inquiry.status,
            "created_at": inquiry.created_at.isoformat(),
        }
        for inquiry in recent
    ]

    return Response({
        "opportunities": opportunity_counts,
        "inquiries": inquiry_counts,
        "recent_inquiries": recent_inquiries,
    })


@never_cache
@api_view(["GET"])
@authentication_classes([VerifiedJWTAuthentication, VerifiedSessionAuthentication])
@permission_classes([IsManagementSuperuser])
def management_inquiries(request):
    inquiries = (
        OpportunityInquiry.objects
        .select_related("opportunity")
        .order_by("-created_at", "-id")[:100]
    )

    results = [
        {
            "id": inquiry.pk,
            "name": inquiry.name,
            "email": inquiry.email,
            "phone": inquiry.phone,
            "organization": inquiry.organization,
            "interest_type": inquiry.interest_type,
            "message": inquiry.message,
            "status": inquiry.status,
            "created_at": inquiry.created_at.isoformat(),
            "opportunity": {
                "reference": inquiry.opportunity.reference,
                "title": inquiry.opportunity.title,
                "slug": inquiry.opportunity.slug,
            },
        }
        for inquiry in inquiries
    ]

    return Response({
        "count": len(results),
        "results": results,
    })



@never_cache
@api_view(["GET", "POST"])
@authentication_classes([VerifiedJWTAuthentication, VerifiedSessionAuthentication])
@permission_classes([IsManagementSuperuser])
def management_opportunities(request):
    if request.method == "POST":
        serializer = OpportunityCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        opportunity = serializer.save()

        return Response(
            {
                "id": opportunity.pk,
                "reference": opportunity.reference,
                "title": opportunity.title,
                "slug": opportunity.slug,
                "status": opportunity.status,
                "visibility": opportunity.visibility,
            },
            status=201,
        )

    opportunities = (
        Opportunity.objects
        .order_by("-updated_at", "-id")[:100]
    )

    results = [
        {
            "id": opportunity.pk,
            "reference": opportunity.reference,
            "title": opportunity.title,
            "slug": opportunity.slug,
            "sector": opportunity.sector,
            "opportunity_type": opportunity.opportunity_type,
            "country": opportunity.country,
            "region": opportunity.region,
            "public_summary": opportunity.public_summary,
            "public_description": opportunity.public_description,
            "status": opportunity.status,
            "visibility": opportunity.visibility,
            "created_at": opportunity.created_at.isoformat(),
            "updated_at": (
                opportunity.updated_at.isoformat()
                if opportunity.updated_at else None
            ),
        }
        for opportunity in opportunities
    ]

    return Response({
        "count": len(results),
        "results": results,
    })



@never_cache
@api_view(["GET"])
@authentication_classes([VerifiedJWTAuthentication])
@permission_classes([IsAuthenticated])
def management_identity(request):
    user = request.user

    return Response({
        "is_management": bool(
            user.is_authenticated
            and user.is_active
            and user.is_superuser
        ),
    })


@never_cache
@api_view(["PATCH"])
@authentication_classes([VerifiedJWTAuthentication, VerifiedSessionAuthentication])
@permission_classes([IsManagementSuperuser])
def management_opportunity_detail(request, opportunity_id):
    from django.db import transaction
    from django.shortcuts import get_object_or_404

    with transaction.atomic():
        opportunity = get_object_or_404(
            Opportunity.objects.select_for_update(),
            pk=opportunity_id,
        )

        if opportunity.status != Opportunity.Status.DRAFT:
            return Response(
                {
                    "detail": (
                        "Only draft opportunities can be edited. "
                        "Return an opportunity to draft before making changes."
                    )
                },
                status=409,
            )

        serializer = OpportunityUpdateSerializer(
            opportunity,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(raise_exception=True)
        opportunity = serializer.save()

    return Response({
        "id": opportunity.pk,
        "reference": opportunity.reference,
        "title": opportunity.title,
        "slug": opportunity.slug,
        "status": opportunity.status,
        "visibility": opportunity.visibility,
        "updated_at": opportunity.updated_at.isoformat(),
    })



@never_cache
@api_view(["POST"])
@authentication_classes([VerifiedJWTAuthentication, VerifiedSessionAuthentication])
@permission_classes([IsManagementSuperuser])
def management_opportunity_workflow(request, opportunity_id):
    from django.db import transaction
    from django.shortcuts import get_object_or_404

    if not isinstance(request.data, dict):
        return Response({"detail": "A JSON object is required."}, status=400)

    if set(request.data.keys()) != {"action"}:
        return Response(
            {"detail": "Only the action field is permitted."},
            status=400,
        )

    action = request.data.get("action")

    transitions = {
        "submit": (
            Opportunity.Status.DRAFT,
            Opportunity.Status.UNDER_REVIEW,
            Opportunity.Visibility.PRIVATE,
            OpportunityPublicationEvent.Action.SUBMITTED,
        ),
        "return": (
            Opportunity.Status.UNDER_REVIEW,
            Opportunity.Status.DRAFT,
            Opportunity.Visibility.PRIVATE,
            OpportunityPublicationEvent.Action.RETURNED,
        ),
        "approve": (
            Opportunity.Status.UNDER_REVIEW,
            Opportunity.Status.PUBLISHED,
            Opportunity.Visibility.PUBLIC,
            OpportunityPublicationEvent.Action.APPROVED,
        ),
    }

    if action not in transitions:
        return Response({"detail": "Invalid workflow action."}, status=400)

    expected_status, next_status, next_visibility, event_action = transitions[action]

    with transaction.atomic():
        opportunity = get_object_or_404(
            Opportunity.objects.select_for_update(),
            pk=opportunity_id,
        )

        if opportunity.status != expected_status:
            return Response(
                {"detail": "Invalid opportunity status transition."},
                status=409,
            )

        if opportunity.visibility != Opportunity.Visibility.PRIVATE:
            return Response(
                {"detail": "Opportunity must be private before this transition."},
                status=409,
            )

        if action == "approve":
            if not all([
                opportunity.reference.strip(),
                opportunity.title.strip(),
                opportunity.public_summary.strip(),
            ]):
                return Response(
                    {"detail": "Required public fields are incomplete."},
                    status=400,
                )

        previous_status = opportunity.status
        opportunity.status = next_status
        opportunity.visibility = next_visibility
        opportunity.save(update_fields=["status", "visibility", "updated_at"])

        event = OpportunityPublicationEvent.objects.create(
            opportunity=opportunity,
            action=event_action,
            previous_status=previous_status,
            new_status=next_status,
            performed_by=request.user,
        )

    return Response({
        "id": opportunity.pk,
        "reference": opportunity.reference,
        "status": opportunity.status,
        "visibility": opportunity.visibility,
        "event_id": event.pk,
        "action": event.action,
    })

# MAKUTANONI_VERIFIED_AUTH_INTEGRATION_V1
