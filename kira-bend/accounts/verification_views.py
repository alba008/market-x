# MAKUTANONI_EMAIL_VERIFICATION_ENDPOINTS_V1

import logging

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import PasswordResetToken
from accounts.services.authentication import (
    find_users_by_email,
)
from accounts.services.email_verification import (
    VerificationError,
    is_privileged_account,
    normalize_email,
    send_verification_email,
    verify_email_token,
)


logger = logging.getLogger(__name__)


class VerifyEmailView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        from accounts.services.auth_guards import guard_rest

        from collections.abc import Mapping

        if not isinstance(request.data, Mapping):
            return Response({"message": "Invalid request."}, status=400)

        limited = guard_rest(request, "verify_email")
        if limited is not None:
            return limited

        token = request.data.get("token")
        password = request.data.get("password")

        if (
            not isinstance(token, str)
            or not isinstance(password, str)
        ):
            return Response(
                {"message": "Token and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                user_id = verify_email_token(
                    token,
                    password,
                )

                # Invalidate any outstanding recovery links.
                PasswordResetToken.objects.filter(
                    user_id=user_id
                ).delete()

                # MAKUTANONI_BUSINESS_EVENT_INTEGRATION_V1
                from django.contrib.auth import get_user_model
                from accounts.services.notifications import (
                    enqueue_account_verified,
                )
                verified_user = get_user_model().objects.get(
                    pk=user_id,
                )
                enqueue_account_verified(verified_user)

        except VerificationError as exc:
            return Response(
                {"message": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "verified": True,
                "message": (
                    "Email verified successfully. "
                    "You can now sign in."
                ),
            },
            status=status.HTTP_200_OK,
        )


class ResendVerificationView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        from accounts.services.auth_guards import guard_rest

        from collections.abc import Mapping

        if not isinstance(request.data, Mapping):
            return Response({"message": "Invalid request."}, status=400)

        limited = guard_rest(request, "resend_verification", email=request.data.get("email"))
        if limited is not None:
            return limited

        response = {
            "message": (
                "If an eligible account exists, "
                "a verification email may be sent."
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
            find_users_by_email(email).filter(
                is_active=True,
                is_staff=False,
                is_superuser=False,
            )[:2]
        )

        if len(matches) != 1:
            return Response(response)

        user = matches[0]

        if is_privileged_account(user):
            return Response(response)

        try:
            send_verification_email(user.pk)

        except VerificationError:
            # Already verified, cooldown or send limit.
            pass

        except Exception:
            logger.warning(
                "Verification resend failed for user_id=%s",
                user.pk,
            )

        return Response(response)
# MAKUTANONI_AUTH_ENDPOINT_GUARDS_V1
