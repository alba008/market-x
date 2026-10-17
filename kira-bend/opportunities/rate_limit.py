import hashlib
import hmac
from datetime import datetime, timedelta, timezone as dt_timezone

from django.conf import settings
from django.db import connection, transaction
from django.utils import timezone

from .models import InquiryRateLimit


LIMIT = 5
WINDOW_SECONDS = 15 * 60


def client_identifier(request):
    remote_addr = request.META.get("REMOTE_ADDR", "")

    if not remote_addr:
        return None

    return hmac.new(
        settings.SECRET_KEY.encode(),
        remote_addr.encode(),
        hashlib.sha256,
    ).hexdigest()


def allow_inquiry_attempt(request):
    key = client_identifier(request)

    if key is None:
        return False

    now = timezone.now()
    timestamp = int(now.timestamp())
    window_timestamp = timestamp - (timestamp % WINDOW_SECONDS)
    window_start = datetime.fromtimestamp(
        window_timestamp,
        tz=dt_timezone.utc,
    )

    table = connection.ops.quote_name(
        InquiryRateLimit._meta.db_table
    )

    with transaction.atomic():
        with connection.cursor() as cursor:
            cursor.execute(
                f"""
                INSERT INTO {table}
                    (client_key, window_start, attempts, updated_at)
                VALUES (%s, %s, 0, %s)
                ON CONFLICT (client_key, window_start)
                DO NOTHING
                """,
                [key, window_start, now],
            )

        counter = (
            InquiryRateLimit.objects
            .select_for_update()
            .get(client_key=key, window_start=window_start)
        )

        if counter.attempts >= LIMIT:
            return False

        counter.attempts += 1
        counter.save(update_fields=["attempts", "updated_at"])

    return True
