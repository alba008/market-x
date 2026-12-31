# MAKUTANONI_AUTH_ENDPOINT_GUARDS_V1

from graphql import GraphQLError

from rest_framework.response import Response

from accounts.services.auth_policies import (
    enforce_auth_policy,
)

from accounts.services.rate_limits import (
    AuthenticationRateLimited,
)


def guard_graphql(info, operation, *, email=None):

    request = info.context.request

    try:
        enforce_auth_policy(
            operation,
            request,
            email=email,
        )

    except AuthenticationRateLimited as exc:

        raise GraphQLError(
            str(exc),
            extensions={
                "code": "RATE_LIMITED",
                "retryAfter": exc.retry_after,
            },
        ) from None


def guard_rest(request, operation, *, email=None):

    try:
        enforce_auth_policy(
            operation,
            request,
            email=email,
        )

    except AuthenticationRateLimited as exc:

        return Response(
            {
                "message": str(exc),
                "code": "RATE_LIMITED",
                "retryAfter": exc.retry_after,
            },
            status=429,
            headers={
                "Retry-After": str(exc.retry_after),
            },
        )

    return None
