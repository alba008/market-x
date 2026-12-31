# MAKUTANONI_BUSINESS_NOTIFICATION_SERVICE_V1

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.validators import validate_email
from django.db import transaction

from accounts.models import NotificationEvent


def administrative_recipient():
    recipient = (
        settings.MAKUTANONI_ADMIN_NOTIFICATION_EMAIL
        .strip()
    )

    if not recipient:
        raise ImproperlyConfigured(
            "Administrative notification recipient is missing."
        )

    validate_email(recipient)

    return recipient


def enqueue_notification(
    *,
    event_key,
    event_type,
    recipient,
    payload,
):
    validate_email(recipient)

    if not isinstance(payload, dict):
        raise ValueError(
            "Notification payload must be a dictionary."
        )

    event, created = (
        NotificationEvent.objects.get_or_create(
            event_key=event_key,
            defaults={
                "event_type": event_type,
                "recipient": recipient,
                "payload": payload,
            },
        )
    )

    return event


@transaction.atomic
def enqueue_listing_submitted(listing):
    if listing.submitted_at is None:
        raise ValueError(
            "Listing has not been submitted."
        )

    dealer = listing.dealer

    payload = {
        "listing_id": str(listing.pk),
        "title": str(listing.title),
        "seller": str(dealer.dealership_name),
        "category": str(listing.category),
        "price": str(listing.price),
        "currency": str(listing.currency),
        "city": str(listing.city),
        "region": str(listing.region),
        "country": str(listing.country),
        "submitted_at": listing.submitted_at.isoformat(),
    }

    identity = (
        f"listing:{listing.pk}:"
        f"{listing.submitted_at.isoformat()}"
    )

    enqueue_notification(
        event_key=f"{identity}:admin",
        event_type="LISTING_SUBMITTED_ADMIN",
        recipient=administrative_recipient(),
        payload=payload,
    )

    seller_email = dealer.user.email.strip()

    if seller_email:
        enqueue_notification(
            event_key=f"{identity}:seller",
            event_type="LISTING_SUBMITTED_SELLER",
            recipient=seller_email,
            payload=payload,
        )


@transaction.atomic
def enqueue_account_verified(user):
    from accounts.services.email_verification import (
        is_email_verified,
    )

    if not is_email_verified(user):
        raise ValueError(
            "Account email has not been verified."
        )

    payload = {
        "user_id": str(user.pk),
        "username": str(user.get_username()),
    }

    enqueue_notification(
        event_key=f"account:{user.pk}:verified:admin",
        event_type="ACCOUNT_VERIFIED_ADMIN",
        recipient=administrative_recipient(),
        payload=payload,
    )

    enqueue_notification(
        event_key=f"account:{user.pk}:welcome",
        event_type="ACCOUNT_WELCOME",
        recipient=user.email.strip(),
        payload=payload,
    )
