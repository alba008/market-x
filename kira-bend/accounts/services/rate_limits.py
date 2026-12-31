# MAKUTANONI_AUTH_RATE_LIMIT_SERVICE_V1

import hashlib
import hmac
import math

from datetime import timedelta

from django.conf import settings
from django.db import connection, transaction
from django.utils import timezone

from accounts.models import AuthenticationRateLimit


class AuthenticationRateLimited(Exception):

    def __init__(self, retry_after):

        self.retry_after = max(1, int(retry_after))

        super().__init__(
            "Too many attempts. Please try again later."
        )


def counter_key(operation, scope, identity):

    if not all(
        isinstance(value, str) and value
        for value in (operation, scope, identity)
    ):
        raise ValueError("Invalid rate-limit identity.")

    message = (
        f"makutanoni:auth-rate:v1:"
        f"{operation}:{scope}:{identity}"
    ).encode("utf-8")

    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        message,
        hashlib.sha256,
    ).hexdigest()


def consume_limit(
    *,
    operation,
    scope,
    identity,
    limit,
    window_seconds,
):

    if not isinstance(limit, int) or not 1 <= limit <= 10000:
        raise ValueError("Invalid rate limit.")

    if (
        not isinstance(window_seconds, int)
        or not 1 <= window_seconds <= 86400
    ):
        raise ValueError("Invalid rate-limit window.")

    if connection.vendor != "postgresql":
        raise RuntimeError(
            "Authentication rate limiting requires PostgreSQL."
        )

    if connection.in_atomic_block:
        raise RuntimeError(
            "Rate limiting must run before business transactions."
        )

    key = counter_key(operation, scope, identity)

    table = connection.ops.quote_name(
        AuthenticationRateLimit._meta.db_table
    )

    with transaction.atomic():

        with connection.cursor() as cursor:

            cursor.execute(
                f"""
                INSERT INTO {table} AS counters
                    (key, count, expires_at, updated_at)
                VALUES (
                    %s,
                    1,
                    statement_timestamp()
                        + (%s * interval '1 second'),
                    statement_timestamp()
                )
                ON CONFLICT (key)
                DO UPDATE SET
                    count = CASE
                        WHEN counters.expires_at
                            <= statement_timestamp()
                        THEN 1
                        ELSE LEAST(counters.count + 1, %s)
                    END,
                    expires_at = CASE
                        WHEN counters.expires_at
                            <= statement_timestamp()
                        THEN statement_timestamp()
                            + (%s * interval '1 second')
                        ELSE counters.expires_at
                    END,
                    updated_at = statement_timestamp()
                RETURNING count, expires_at
                """,
                [
                    key,
                    window_seconds,
                    limit + 1,
                    window_seconds,
                ],
            )

            count, expires_at = cursor.fetchone()

    # Reject only after the counter transaction commits.

    if count > limit:

        retry_after = math.ceil(
            (expires_at - timezone.now()).total_seconds()
        )

        raise AuthenticationRateLimited(retry_after)

    return {
        "remaining": max(0, limit - count),
        "expires_at": expires_at,
    }


def clear_limit(*, operation, scope, identity):

    key = counter_key(operation, scope, identity)

    return AuthenticationRateLimit.objects.filter(
        pk=key,
    ).delete()[0]


def cleanup_expired_limits(
    *,
    retention_seconds=3600,
    batch_size=1000,
):

    if not 0 <= retention_seconds <= 86400:
        raise ValueError("Invalid retention period.")

    if not 1 <= batch_size <= 5000:
        raise ValueError("Invalid cleanup batch size.")

    cutoff = timezone.now() - timedelta(
        seconds=retention_seconds,
    )

    with transaction.atomic():

        keys = list(
            AuthenticationRateLimit.objects
            .select_for_update(skip_locked=True)
            .filter(expires_at__lte=cutoff)
            .order_by("expires_at", "pk")
            .values_list("pk", flat=True)[:batch_size]
        )

        if not keys:
            return 0

        return AuthenticationRateLimit.objects.filter(
            pk__in=keys,
            expires_at__lte=cutoff,
        ).delete()[0]
