# MAKUTANONI_AUTH_SECURITY_POLICIES_V1

from accounts.services.rate_limits import (
    consume_limit,
)

from accounts.services.request_identity import (
    resolve_client_ip,
    normalize_email_identity,
)


IP_POLICIES = {
    "login": (30, 900),
    "register": (10, 3600),
    "resend_verification": (20, 3600),
    "verify_email": (30, 900),
    "password_recovery": (20, 3600),
    "password_reset": (20, 900),
    "refresh": (60, 60),
}


EMAIL_POLICIES = {
    "login": (5, 900),
    "register": (3, 3600),
    "resend_verification": (5, 86400),
    "password_recovery": (3, 3600),
}


def enforce_auth_policy(
    operation,
    request,
    *,
    email=None,
):

    if operation not in IP_POLICIES:
        raise ValueError(
            "Unknown authentication operation."
        )

    ip = resolve_client_ip(request)

    limit, window = IP_POLICIES[operation]

    consume_limit(
        operation=operation,
        scope="ip",
        identity=ip,
        limit=limit,
        window_seconds=window,
    )

    if operation not in EMAIL_POLICIES:
        return

    identity = normalize_email_identity(email)

    if identity is None:
        return

    limit, window = EMAIL_POLICIES[operation]

    # Login identity limits are scoped to the
    # requesting IP to reduce targeted lockouts.
    if operation == "login":
        identity = f"{ip}|{identity}"
        scope = "ip_email"
    else:
        scope = "email"

    consume_limit(
        operation=operation,
        scope=scope,
        identity=identity,
        limit=limit,
        window_seconds=window,
    )
