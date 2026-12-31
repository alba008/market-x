# MAKUTANONI_UNIFIED_LISTING_SEO_V1

import logging

from django.http import Http404, HttpResponse
from django.utils.html import escape
from django.views.decorators.http import require_GET

from .models import Listing, ListingStatus, ModerationStatus
from .seo_renderer import render_public_page


logger = logging.getLogger(__name__)


@require_GET
def listing_seo_preview(request, listing_id):

    listing = (
        Listing.objects
        .filter(
            pk=listing_id,
            status=ListingStatus.PUBLISHED,
            moderation_status=ModerationStatus.APPROVED,
        )
        .first()
    )

    if listing is None:
        raise Http404("Listing not found")

    title = f"{listing.title} | Makutanoni"

    location = ", ".join(
        str(value).strip()
        for value in (
            listing.city,
            listing.region,
            listing.country,
        )
        if value and str(value).strip()
    )

    full_description = (
        listing.description or ""
    ).strip()

    description = " ".join(
        " - ".join(
            part
            for part in (
                full_description,
                location,
            )
            if part
        ).split()
    )[:160] or "Explore this listing on Makutanoni."

    canonical = (
        f"https://makutanoni.com/listing/{listing.pk}"
    )

    price = getattr(listing, "price", None)
    currency = getattr(listing, "currency", "") or ""

    price_label = (
        f"{currency} {price}".strip()
        if price is not None
        else "Price on request"
    )

    body_html = (
        '<main id="seo-listing-fallback">'
        f'<h1>{escape(listing.title)}</h1>'
        f'<p>{escape(price_label)}</p>'
        f'<p>{escape(location)}</p>'
        f'<p>{escape(full_description)}</p>'
        '<nav aria-label="Marketplace navigation">'
        '<a href="/">Makutanoni</a> | '
        '<a href="/marketplace">Marketplace</a> | '
        '<a href="/opportunities">Opportunities</a>'
        '</nav>'
        '</main>'
    )

    try:
        html = render_public_page(
            title=title,
            description=description,
            canonical=canonical,
            body_html=body_html,
        )
    except (OSError, ValueError):
        logger.exception(
            "Public frontend shell unavailable."
        )
        return HttpResponse(
            "Marketplace temporarily unavailable.",
            status=503,
        )

    response = HttpResponse(
        html,
        content_type="text/html; charset=utf-8",
    )

    response["Cache-Control"] = "no-store"

    return response
