from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework import status

from market.models import Listing, ListingImage, ListingStatus, ModerationStatus
from accounts.models import DealerProfile

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def upload_listing_image(request, listing_id: int):
    """
    Auth required.
    Only the dealer who owns the listing can upload images.
    """
    user = request.user
    dealer = getattr(user, "dealer_profile", None)
    if not dealer:
        return Response({"detail": "Dealer profile not found."}, status=status.HTTP_400_BAD_REQUEST)

    listing = Listing.objects.filter(id=listing_id, dealer=dealer).first()
    if not listing:
        return Response({"detail": "Listing not found."}, status=status.HTTP_404_NOT_FOUND)

    # MAKUTANONI_IMAGE_EDIT_LOCK_V1
    def seller_can_edit_images(obj):
        return (
            obj.status == ListingStatus.DRAFT
            and obj.moderation_status == ModerationStatus.PENDING
            and obj.submitted_at is None
        )

    # MAKUTANONI_IMAGE_LIST_GET_V1
    if request.method == "GET":
        images = ListingImage.objects.filter(
            listing=listing
        ).order_by("sort_order", "id")

        return Response({
            "listingId": listing.id,
            "count": images.count(),
            "images": [
                {
                    "id": image.id,
                    # MAKUTANONI_IMAGE_GET_UPLOAD_ID_V1
                    "uploadId": str(image.upload_id) if image.upload_id else None,
                    "imageUrl": (
                        request.build_absolute_uri(image.image.url)
                        if image.image else None
                    ),
                    "thumbnailUrl": (
                        request.build_absolute_uri(image.thumbnail.url)
                        if image.thumbnail else None
                    ),
                    "isCover": image.is_cover,
                    "sortOrder": image.sort_order,
                }
                for image in images
            ],
        })

    if not seller_can_edit_images(listing):
        return Response(
            {"detail": "listing is locked for editing"},
            status=status.HTTP_403_FORBIDDEN,
        )

    img = request.FILES.get("image")
    if not img:
        return Response({"detail": "Missing 'image' file."}, status=status.HTTP_400_BAD_REQUEST)

    # MAKUTANONI_IMAGE_LIMIT_V1
    MAX_LISTING_IMAGES = 5
    MAX_IMAGE_BYTES = 2 * 1024 * 1024

    if img.size > MAX_IMAGE_BYTES:
        return Response(
            {"detail": "Image exceeds the 2 MB upload limit."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if img.content_type not in ("image/jpeg", "image/png", "image/webp"):
        return Response(
            {"detail": "Only JPEG, PNG and WebP images are allowed."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # MAKUTANONI_EARLY_RETRY_V1
    import uuid

    raw_upload_id = request.data.get("upload_id")
    upload_id = None

    if raw_upload_id is not None:
        try:
            upload_id = uuid.UUID(str(raw_upload_id))
        except (ValueError, TypeError, AttributeError):
            return Response(
                {"detail": "Invalid upload_id UUID."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    if upload_id is not None:
        existing = ListingImage.objects.filter(upload_id=upload_id).first()
        if existing is not None:
            if existing.listing_id != listing.pk:
                return Response(
                    {"detail": "Upload identifier already in use."},
                    status=status.HTTP_409_CONFLICT,
                )

            return Response(
                {
                    "id": existing.id,
                    "uploadId": str(existing.upload_id),
                    "imageUrl": request.build_absolute_uri(existing.image.url),
                    "thumbnailUrl": (
                        request.build_absolute_uri(existing.thumbnail.url)
                        if existing.thumbnail else None
                    ),
                    "isCover": existing.is_cover,
                    "sortOrder": existing.sort_order,
                    "alreadyUploaded": True,
                },
                status=status.HTTP_200_OK,
            )

    try:
        sort_order = int(request.data.get("sort_order", 0) or 0)
    except (ValueError, TypeError):
        return Response(
            {"detail": "Invalid photo sort order."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if sort_order < 0 or sort_order > 4:
        return Response(
            {"detail": "Photo sort order must be between 0 and 4."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    is_cover = str(request.data.get("is_cover", "false")).lower() in ("1", "true", "yes")

    # MAKUTANONI_REST_SANITIZER_V1
    from django.core.exceptions import ValidationError
    from market.utils.image_sanitizer import sanitize_listing_image

    try:
        safe_image = sanitize_listing_image(img)
    except ValidationError as exc:
        return Response(
            {"detail": exc.messages[0]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # MAKUTANONI_REST_IDEMPOTENCY_V1
    from django.db import transaction

    # MAKUTANONI_REST_IMAGE_LOCK_V1
    with transaction.atomic():
        # MAKUTANONI_UUID_ADVISORY_LOCK_V1
        # Serialize the same upload UUID across different listings.
        # Acquire this before the listing row lock.
        if upload_id is not None:
            from django.db import connection

            lock_key = int.from_bytes(
                upload_id.bytes[:8], byteorder="big", signed=True
            )

            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT pg_advisory_xact_lock(%s)",
                    [lock_key],
                )

        # Serialize uploads for this listing.
        locked_listing = Listing.objects.select_for_update().get(pk=listing.pk)

        # Recheck under the row lock to prevent upload/submission races.
        if not seller_can_edit_images(locked_listing):
            return Response(
                {"detail": "listing is locked for editing"},
                status=status.HTTP_403_FORBIDDEN,
            )

        if upload_id is not None:
            existing = ListingImage.objects.filter(upload_id=upload_id).first()

            if existing is not None:
                if existing.listing_id != listing.pk:
                    return Response(
                        {"detail": "Upload identifier already in use."},
                        status=status.HTTP_409_CONFLICT,
                    )

                return Response(
                    {
                        "id": existing.id,
                        "uploadId": str(existing.upload_id),
                        "imageUrl": request.build_absolute_uri(existing.image.url),
                        "thumbnailUrl": (
                            request.build_absolute_uri(existing.thumbnail.url)
                            if existing.thumbnail else None
                        ),
                        "isCover": existing.is_cover,
                        "sortOrder": existing.sort_order,
                        "alreadyUploaded": True,
                    },
                    status=status.HTTP_200_OK,
                )

        if ListingImage.objects.filter(listing=listing).count() >= MAX_LISTING_IMAGES:
            return Response(
                {"detail": "Maximum 5 images allowed per listing (1 cover + 4 additional)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Create without cover first to respect the unique-cover constraint.
        li = ListingImage.objects.create(
            listing=listing,
            image=safe_image,
            upload_id=upload_id,
            sort_order=sort_order,
            is_cover=False,
        )

        if is_cover:
            ListingImage.objects.filter(
                listing=listing, is_cover=True
            ).exclude(pk=li.pk).update(is_cover=False)

            li.is_cover = True
            li.save(update_fields=["is_cover"])

    return Response(
        {
            "id": li.id,
            "uploadId": str(li.upload_id) if li.upload_id else None,
            "alreadyUploaded": False,
            "imageUrl": request.build_absolute_uri(li.image.url) if li.image else None,
            "thumbnailUrl": request.build_absolute_uri(li.thumbnail.url) if li.thumbnail else None,
            "isCover": li.is_cover,
            "sortOrder": li.sort_order,
        },
        status=status.HTTP_201_CREATED,
    )
