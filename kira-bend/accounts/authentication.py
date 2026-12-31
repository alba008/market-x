# MAKUTANONI_VERIFIED_AUTHENTICATION_BOUNDARY_V1

from rest_framework.authentication import (
    SessionAuthentication,
)
from rest_framework.exceptions import (
    AuthenticationFailed,
)
from rest_framework_simplejwt.authentication import (
    JWTAuthentication,
)

from accounts.services.email_verification import (
    is_email_verified,
)


def require_verified_account(user):
    if (
        user is None
        or not user.is_authenticated
        or not user.is_active
    ):
        raise AuthenticationFailed(
            "Authentication required.",
            code="authentication_required",
        )

    if not is_email_verified(user):
        raise AuthenticationFailed(
            "Email verification required.",
            code="email_verification_required",
        )

    return user


class VerifiedJWTAuthentication(JWTAuthentication):

    def get_user(self, validated_token):
        user = super().get_user(validated_token)

        return require_verified_account(user)


class VerifiedSessionAuthentication(SessionAuthentication):

    def authenticate(self, request):
        result = super().authenticate(request)

        if result is None:
            return None

        user, auth = result

        require_verified_account(user)

        return user, auth

