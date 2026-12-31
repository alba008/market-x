# MAKUTANONI_REQUEST_IDENTITY_V1

from ipaddress import ip_address

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


def normalize_ip(value):

    if not isinstance(value, str):
        return None

    value = value.strip()

    if not value or len(value) > 64 or "%" in value:
        return None

    try:
        address = ip_address(value)
    except ValueError:
        return None

    mapped = getattr(address, "ipv4_mapped", None)

    if mapped is not None:
        address = mapped

    return str(address)


def trusted_proxy_addresses():

    result = set()

    for value in settings.MAKUTANONI_TRUSTED_PROXY_IPS:

        address = normalize_ip(value)

        if address is None:
            raise ImproperlyConfigured(
                "Invalid trusted proxy address."
            )

        result.add(address)

    return frozenset(result)


def resolve_client_ip(request):

    meta = getattr(request, "META", {})

    peer = normalize_ip(
        meta.get("REMOTE_ADDR")
    )

    if peer is None:
        return "unknown"

    if peer not in trusted_proxy_addresses():
        return peer

    forwarded = normalize_ip(
        meta.get("HTTP_X_REAL_IP")
    )

    if forwarded is None:
        return peer

    return forwarded


def normalize_email_identity(value):

    if not isinstance(value, str):
        return None

    value = value.strip().lower()

    if not value or len(value) > 254:
        return None

    return value
