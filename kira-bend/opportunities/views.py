from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.middleware.csrf import get_token

from .models import Opportunity


PUBLIC_FIELDS = (
    "reference",
    "title",
    "slug",
    "sector",
    "opportunity_type",
    "country",
    "region",
    "public_summary",
    "public_description",
)


@require_GET
def public_opportunities(request):
    opportunities = (
        Opportunity.objects.filter(
            status=Opportunity.Status.PUBLISHED,
            visibility=Opportunity.Visibility.PUBLIC,
        )
        .values(*PUBLIC_FIELDS)
        .order_by("-created_at")
    )

    return JsonResponse({
        "results": list(opportunities),
    })



import json

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.http import HttpResponseNotAllowed
from django.views.decorators.csrf import csrf_protect

from .models import OpportunityInquiry
from .rate_limit import allow_inquiry_attempt


@csrf_protect
def submit_opportunity_inquiry(request, slug):
    if request.method != "POST":
        return HttpResponseNotAllowed(["POST"])

    opportunity = Opportunity.objects.filter(
        slug=slug,
        status=Opportunity.Status.PUBLISHED,
        visibility=Opportunity.Visibility.PUBLIC,
    ).first()

    if opportunity is None:
        return JsonResponse({"error": "Not found"}, status=404)

    if len(request.body) > 8192:
        return JsonResponse({"error": "Request too large"}, status=413)

    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    if not isinstance(data, dict):
        return JsonResponse({"error": "Expected a JSON object"}, status=400)

    fields = {
        "name": 150,
        "email": 254,
        "phone": 40,
        "organization": 200,
        "interest_type": 100,
        "message": 3000,
    }

    cleaned = {}

    for field, maximum in fields.items():
        value = data.get(field, "")

        if not isinstance(value, str):
            return JsonResponse(
                {"error": f"Invalid {field}"},
                status=400,
            )

        value = value.strip()

        if len(value) > maximum:
            return JsonResponse(
                {"error": f"{field} is too long"},
                status=400,
            )

        cleaned[field] = value

    if not cleaned["name"] or not cleaned["email"] or not cleaned["message"]:
        return JsonResponse(
            {"error": "Name, email and message are required"},
            status=400,
        )

    try:
        validate_email(cleaned["email"])
    except ValidationError:
        return JsonResponse({"error": "Invalid email"}, status=400)

    if not allow_inquiry_attempt(request):
        response = JsonResponse(
            {"error": "Too many inquiries. Please try again later."},
            status=429,
        )
        response["Retry-After"] = "900"
        return response

    OpportunityInquiry.objects.create(
        opportunity=opportunity,
        **cleaned,
    )

    return JsonResponse(
        {"message": "Inquiry received for review"},
        status=201,
    )


@require_GET
def public_opportunity_detail(request, slug):
    opportunity = (
        Opportunity.objects.filter(
            slug=slug,
            status=Opportunity.Status.PUBLISHED,
            visibility=Opportunity.Visibility.PUBLIC,
        )
        .values(*PUBLIC_FIELDS)
        .first()
    )

    if opportunity is None:
        return JsonResponse({"error": "Not found"}, status=404)

    return JsonResponse(opportunity)


@require_GET
def opportunity_csrf_token(request):
    return JsonResponse({"csrfToken": get_token(request)})
