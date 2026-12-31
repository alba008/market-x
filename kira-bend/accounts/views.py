# MAKUTANONI_SECURE_PASSWORD_RECOVERY_V1

import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import (
    validate_password,
)
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import (
    urlsafe_base64_encode,
    urlsafe_base64_decode,
)

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import PasswordResetToken
from accounts.services.authentication import (
    find_users_by_email,
)
from accounts.services.email_verification import (
    normalize_email,
    is_email_verified,
    is_privileged_account,
)
from market.utils.emails import send_app_email


logger = logging.getLogger(__name__)


def recovery_eligible(user):
    return bool(
        user
        and user.is_active
        and not is_privileged_account(user)
        and is_email_verified(user)
    )


class RequestPasswordResetView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        from accounts.services.auth_guards import guard_rest

        from collections.abc import Mapping

        if not isinstance(request.data, Mapping):
            return Response({"message": "Invalid request."}, status=400)

        limited = guard_rest(request, "password_recovery", email=request.data.get("email"))
        if limited is not None:
            return limited

        response = {
            "message": (
                "If an eligible account exists, "
                "password recovery instructions may be sent."
            )
        }

        raw_email = request.data.get("email")

        if (
            not isinstance(raw_email, str)
            or len(raw_email) > 254
        ):
            return Response(response)

        email = normalize_email(raw_email)

        try:
            validate_email(email)
        except ValidationError:
            return Response(response)

        matches = list(
            find_users_by_email(email)[:2]
        )

        if len(matches) != 1:
            return Response(response)

        user = matches[0]

        if not recovery_eligible(user):
            return Response(response)

        uid = urlsafe_base64_encode(
            force_bytes(user.pk)
        )

        token = default_token_generator.make_token(user)

        base = settings.FRONTEND_BASE_URL.rstrip("/")

        # Fragment prevents the recovery credential from
        # being included in ordinary HTTP request URLs.
        link = (
            f"{base}/reset-password"
            f"#token={uid}.{token}"
        )

        try:
            send_app_email(
                to=[email],
                subject="Reset your Makutanoni password",
                context={
                    "text": (
                        "A password reset was requested "
                        "for your Makutanoni account.\n\n"
                        f"{link}\n\n"
                        "This link expires in one hour.\n"
                        "If you did not request this reset, "
                        "you can ignore this message."
                    )
                },
            )

        except Exception:
            logger.warning(
                "Password recovery delivery failed "
                "for user_id=%s",
                user.pk,
            )

        return Response(response)


class ResetPasswordView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        from accounts.services.auth_guards import guard_rest

        from collections.abc import Mapping

        if not isinstance(request.data, Mapping):
            return Response({"message": "Invalid request."}, status=400)

        limited = guard_rest(request, "password_reset")
        if limited is not None:
            return limited

        raw_token = request.data.get("token")
        password = request.data.get("password")

        invalid = {
            "message": "Invalid or expired recovery link."
        }

        if (
            not isinstance(raw_token, str)
            or not 1 <= len(raw_token) <= 512
        ):
            return Response(
                invalid,
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            not isinstance(password, str)
            or not 1 <= len(password) <= 128
        ):
            return Response(
                {"message": "Enter a valid password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            uid, token = raw_token.split(".", 1)

            user_id = int(
                force_str(urlsafe_base64_decode(uid))
            )

            if not 1 <= user_id <= 9223372036854775807:
                raise ValueError("Invalid identity.")

        except (ValueError, TypeError, OverflowError):
            return Response(
                invalid,
                status=status.HTTP_400_BAD_REQUEST,
            )

        User = get_user_model()

        with transaction.atomic():
            user = (
                User.objects.select_for_update()
                .filter(pk=user_id)
                .first()
            )

            if (
                not recovery_eligible(user)
                or not default_token_generator.check_token(
                    user, token
                )
            ):
                return Response(
                    invalid,
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                validate_password(password, user=user)

            except ValidationError as exc:
                return Response(
                    {"message": " ".join(exc.messages)},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user.set_password(password)
            user.save(update_fields=["password"])

            PasswordResetToken.objects.filter(
                user=user
            ).delete()

        return Response(
            {
                "message": (
                    "Password updated successfully. "
                    "Please sign in again."
                )
            },
            status=status.HTTP_200_OK,
        )
# MAKUTANONI_AUTH_ENDPOINT_GUARDS_V1
