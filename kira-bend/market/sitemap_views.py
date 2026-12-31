from xml.etree.ElementTree import Element, SubElement, tostring

from django.http import HttpResponse
from django.views.decorators.http import require_GET

from .models import Listing, ListingStatus, ModerationStatus


SITE = "https://makutanoni.com"

STATIC_PATHS = (
    "/",
    "/marketplace",
    "/opportunities",
    "/blog",
    "/contact",
)


@require_GET
def sitemap_xml(request):
    root = Element(
        "urlset",
        xmlns="http://www.sitemaps.org/schemas/sitemap/0.9",
    )

    for path in STATIC_PATHS:
        url = SubElement(root, "url")
        SubElement(url, "loc").text = SITE + path

    listings = (
        Listing.objects
        .filter(
            status=ListingStatus.PUBLISHED,
            moderation_status=ModerationStatus.APPROVED,
        )
        .order_by("pk")
        .values_list("pk", "updated_at")
        .iterator(chunk_size=1000)
    )

    for listing_id, updated_at in listings:
        url = SubElement(root, "url")

        SubElement(url, "loc").text = (
            f"{SITE}/listing/{listing_id}"
        )

        if updated_at is not None:
            SubElement(url, "lastmod").text = (
                updated_at.date().isoformat()
            )

    xml = (
        b'<?xml version="1.0" encoding="UTF-8"?>\n'
        + tostring(root, encoding="utf-8")
    )

    return HttpResponse(
        xml,
        content_type="application/xml; charset=utf-8",
    )
