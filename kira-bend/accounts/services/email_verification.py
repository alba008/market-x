# MAKUTANONI_EMAIL_VERIFICATION_SERVICE_V1

import hashlib
import secrets

from datetime import timedelta
from urllib.parse import urlencode

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.validators import validate_email
from django.db import transaction
from django.utils import timezone

from accounts.models import EmailVerification, UserProfile
from market.utils.emails import send_app_email


TOKEN_LIFETIME = timedelta(hours=24)
RESEND_COOLDOWN = timedelta(seconds=60)
SEND_WINDOW = timedelta(hours=24)
MAX_SENDS_PER_WINDOW = 5


class VerificationError(Exception):
    pass


def normalize_email(email):
    return (email or "").strip().lower()


def digest_token(token):
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


# MAKUTANONI_FINAL_ENROLLMENT_SECURITY_V1

def is_privileged_account(user):
    if not user:
        return False

    return bool(
        user.is_staff
        or user.is_superuser
        or UserProfile.objects.filter(
            user_id=user.pk,
            role="STAFF",
        ).exists()
    )


def is_email_verified(user):
    if not user or not user.is_authenticated:
        return False

    if not user.is_active:
        return False

    email = normalize_email(user.email)

    if not email:
        return False

    return EmailVerification.objects.filter(
        user_id=user.pk,
        email=email,
        verified_at__isnull=False,
    ).exists()


def issue_verification_token(user_id):
    User = get_user_model()

    with transaction.atomic():
        user = User.objects.select_for_update().get(
            pk=user_id
        )

        if not user.is_active:
            raise VerificationError(
                "Account unavailable."
            )

        if is_privileged_account(user):
            raise VerificationError(
                "Account verification requires support."
            )

        email = normalize_email(user.email)
        validate_email(email)

        record, _ = (
            EmailVerification.objects
            .select_for_update()
            .get_or_create(
                user=user,
                defaults={"email": email},
            )
        )

        now = timezone.now()

        if (
            record.email == email
            and record.verified_at is not None
        ):
            raise VerificationError(
                "Email already verified."
            )

        if (
            record.last_sent_at
            and now - record.last_sent_at
            < RESEND_COOLDOWN
        ):
            raise VerificationError(
                "Please wait before requesting another email."
            )

        if (
            not record.send_window_started_at
            or now - record.send_window_started_at
            >= SEND_WINDOW
        ):
            record.send_window_started_at = now
            record.send_count = 0

        if record.send_count >= MAX_SENDS_PER_WINDOW:
            raise VerificationError(
                "Verification request limit reached."
            )

        raw_token = secrets.token_urlsafe(32)

        record.email = email
        record.token_digest = digest_token(raw_token)
        record.expires_at = now + TOKEN_LIFETIME
        record.verified_at = None
        record.last_sent_at = now
        record.send_count += 1

        record.save()

    return email, raw_token


def send_verification_email(user_id):
    email, raw_token = issue_verification_token(
        user_id
    )

    base_url = settings.FRONTEND_BASE_URL.rstrip("/")

    query = urlencode({"token": raw_token})

    verification_url = (
        f"{base_url}/verify-email#{query}"
    )

    send_app_email(
        to=[email],
        subject="Verify your Makutanoni account",
        context={
            "text": (
                "Welcome to Makutanoni.\n\n"
                "Please confirm your email address "
                "to activate your account.\n\n"
                "Existing users must enter their current password. "
                "New users should choose a secure password.\n\n"
                f"{verification_url}\n\n"
                "This link expires after 24 hours.\n\n"
                "If you did not request this account, "
                "you can ignore this email.\n\n"
                "Makutanoni\n"
                "The Watcher Enterprises\n"
                "https://makutanoni.com"
            )
        },
    )


# MAKUTANONI_SECURE_ACCOUNT_ACTIVATION_V1
def verify_email_token(raw_token, password):
    from django.contrib.auth.password_validation import (
        validate_password,
    )
    from django.core.exceptions import ValidationError

    if (
        not isinstance(raw_token, str)
        or not 32 <= len(raw_token) <= 128
    ):
        raise VerificationError(
            "Invalid or expired verification link."
        )

    if (
        not isinstance(password, str)
        or not 1 <= len(password) <= 128
    ):
        raise VerificationError(
            "Enter a valid password."
        )

    token_digest = digest_token(raw_token)
    User = get_user_model()

    with transaction.atomic():
        user_id = (
            EmailVerification.objects
            .filter(token_digest=token_digest)
            .values_list("user_id", flat=True)
            .first()
        )

        if user_id is None:
            raise VerificationError(
                "Invalid or expired verification link."
            )

        user = (
            User.objects.select_for_update()
            .filter(pk=user_id)
            .first()
        )

        record = (
            EmailVerification.objects
            .select_for_update()
            .filter(
                user_id=user_id,
                token_digest=token_digest,
            )
            .first()
        )

        now = timezone.now()

        if (
            user is None
            or record is None
            or not user.is_active
            or record.verified_at is not None
            or record.expires_at is None
            or record.expires_at <= now
            or record.email != normalize_email(user.email)
        ):
            raise VerificationError(
                "Invalid or expired verification link."
            )

        # Privileged account enrollment requires a
        # separate controlled administrative process.
        if is_privileged_account(user):
            raise VerificationError(
                "Account verification requires support."
            )

        if user.has_usable_password():
            if not user.check_password(password):
                raise VerificationError(
                    "Unable to verify account credentials."
                )
        else:
            try:
                validate_password(password, user=user)
            except ValidationError as exc:
                raise VerificationError(
                    " ".join(exc.messages)
                ) from None

            user.set_password(password)
            user.save(update_fields=["password"])

        record.verified_at = now
        record.token_digest = None
        record.expires_at = None

        record.save(
            update_fields=[
                "verified_at",
                "token_digest",
                "expires_at",
                "updated_at",
            ]
        )

        return user.pk

