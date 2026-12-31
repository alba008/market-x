# MAKUTANONI_NOTIFICATION_DELIVERY_V1

import logging
import uuid

from datetime import timedelta

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from accounts.models import NotificationEvent
from accounts.services.notification_renderer import (
    render_notification,
)


logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 6

RETRY_DELAYS = (
    60,
    300,
    900,
    3600,
    21600,
)

CLAIM_TIMEOUT = timedelta(minutes=15)


def recover_abandoned_claims():
    now = timezone.now()

    abandoned = NotificationEvent.objects.filter(
        status=NotificationEvent.Status.PROCESSING,
        locked_at__lte=now - CLAIM_TIMEOUT,
    )

    failed = abandoned.filter(
        attempts__gte=MAX_ATTEMPTS,
    ).update(
        status=NotificationEvent.Status.FAILED,
        locked_at=None,
        claim_id=None,
        last_error="Delivery claim expired.",
        updated_at=now,
    )

    recovered = abandoned.filter(
        attempts__lt=MAX_ATTEMPTS,
    ).update(
        status=NotificationEvent.Status.PENDING,
        locked_at=None,
        claim_id=None,
        next_attempt_at=now,
        last_error="Delivery claim expired.",
        updated_at=now,
    )

    return {
        "recovered": recovered,
        "failed": failed,
    }


@transaction.atomic
def claim_next_notification():
    now = timezone.now()

    event = (
        NotificationEvent.objects
        .select_for_update(skip_locked=True)
        .filter(
            status=NotificationEvent.Status.PENDING,
            next_attempt_at__lte=now,
            attempts__lt=MAX_ATTEMPTS,
        )
        .order_by("next_attempt_at", "created_at", "pk")
        .first()
    )

    if event is None:
        return None

    event.status = NotificationEvent.Status.PROCESSING
    event.claim_id = uuid.uuid4()
    event.locked_at = now
    event.attempts += 1

    event.save(
        update_fields=[
            "status",
            "claim_id",
            "locked_at",
            "attempts",
            "updated_at",
        ]
    )

    return event


def owned_claim(event):
    return NotificationEvent.objects.filter(
        pk=event.pk,
        status=NotificationEvent.Status.PROCESSING,
        claim_id=event.claim_id,
    )


def mark_sent(event):
    now = timezone.now()

    updated = owned_claim(event).update(
        status=NotificationEvent.Status.SENT,
        sent_at=now,
        locked_at=None,
        claim_id=None,
        last_error="",
        updated_at=now,
    )

    return updated == 1


def mark_delivery_failure(event, error):
    now = timezone.now()

    # Store only the exception type.
    # SMTP responses may contain private information.
    safe_error = type(error).__name__[:500]

    if event.attempts >= MAX_ATTEMPTS:
        next_status = NotificationEvent.Status.FAILED
        next_attempt = now

    else:
        next_status = NotificationEvent.Status.PENDING

        delay = RETRY_DELAYS[event.attempts - 1]

        next_attempt = now + timedelta(seconds=delay)

    updated = owned_claim(event).update(
        status=next_status,
        next_attempt_at=next_attempt,
        locked_at=None,
        claim_id=None,
        last_error=safe_error,
        updated_at=now,
    )

    logger.warning(
        "Notification delivery failed: "
        "event_id=%s attempt=%s error_type=%s",
        event.pk,
        event.attempts,
        safe_error,
    )

    return updated == 1


def deliver_notification(event):
    if not owned_claim(event).exists():
        return "claim_lost"

    try:
        content = render_notification(event)

        message = EmailMultiAlternatives(
            subject=content["subject"],
            body=content["text"],
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[event.recipient],
        )

        message.attach_alternative(
            content["html"],
            "text/html",
        )

        delivered = message.send(
            fail_silently=False,
        )

        if delivered != 1:
            raise RuntimeError(
                "Email backend did not accept message."
            )

    except Exception as exc:
        if mark_delivery_failure(event, exc):
            return "failed"

        return "claim_lost"

    if mark_sent(event):
        return "sent"

    logger.warning(
        "Notification accepted by email backend "
        "but delivery claim was lost: event_id=%s",
        event.pk,
    )

    return "claim_lost"


def process_notification_queue(limit=10):
    if not isinstance(limit, int) or not 1 <= limit <= 50:
        raise ValueError(
            "Notification batch limit must be between 1 and 50."
        )

    recovery = recover_abandoned_claims()

    result = {
        "processed": 0,
        "sent": 0,
        "failed": 0,
        "claim_lost": 0,
        "recovered": recovery["recovered"],
        "abandoned_failed": recovery["failed"],
    }

    for _ in range(limit):
        event = claim_next_notification()

        if event is None:
            break

        outcome = deliver_notification(event)

        result["processed"] += 1
        result[outcome] += 1

    return result
