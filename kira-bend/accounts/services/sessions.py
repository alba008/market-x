# MAKUTANONI_VERIFIED_REFRESH_V1

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils.crypto import constant_time_compare

from rest_framework.exceptions import AuthenticationFailed

from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.utils import get_md5_hash_password
from rest_framework_simplejwt.serializers import (
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.exceptions import TokenError

from accounts.authentication import require_verified_account


def refresh_verified_session(raw_refresh):
    if (
        not isinstance(raw_refresh, str)
        or not 1 <= len(raw_refresh) <= 8192
    ):
        raise TokenError("Invalid refresh token.")

    initial_token = RefreshToken(raw_refresh)

    user_id = initial_token.get(
        api_settings.USER_ID_CLAIM
    )

    if user_id is None:
        raise TokenError("Invalid refresh token.")

    User = get_user_model()

    with transaction.atomic():

        user = (
            User.objects.select_for_update()
            .filter(
                **{
                    api_settings.USER_ID_FIELD: user_id
                }
            )
            .first()
        )

        if user is None:
            raise AuthenticationFailed(
                "Invalid refresh token."
            )

        require_verified_account(user)

        # Revalidate after obtaining the account lock.
        # A concurrent refresh may have consumed this token.
        token = RefreshToken(raw_refresh)

        expected_hash = get_md5_hash_password(
            user.password
        )

        actual_hash = token.get(
            api_settings.REVOKE_TOKEN_CLAIM
        )

        if (
            not isinstance(actual_hash, str)
            or not constant_time_compare(
                actual_hash,
                expected_hash,
            )
        ):
            raise AuthenticationFailed(
                "Session credentials have changed."
            )

        serializer = TokenRefreshSerializer(
            data={"refresh": raw_refresh}
        )

        serializer.is_valid(raise_exception=True)

        result = serializer.validated_data

        return {
            "access": str(result["access"]),
            "refresh": str(result["refresh"]),
        }
