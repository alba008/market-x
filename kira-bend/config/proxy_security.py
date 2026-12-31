# MAKUTANONI_TRUSTED_HTTPS_V1

import os
from ipaddress import ip_address


def normalize_address(value):
    try:
        address = ip_address(value.strip())

        mapped = getattr(address, "ipv4_mapped", None)

        return str(mapped or address)

    except (AttributeError, ValueError):
        return None


class TrustedProxyHTTPSMiddleware:

    def __init__(self, get_response):
        self.get_response = get_response

        configured = os.environ.get(
            "MAKUTANONI_TRUSTED_PROXY_IPS",
            "",
        )

        self.trusted_proxies = frozenset(
            address
            for value in configured.split(",")
            if (address := normalize_address(value))
        )

    def __call__(self, request):

        peer = normalize_address(
            request.META.get("REMOTE_ADDR", "")
        )

        protocol = request.META.get(
            "HTTP_X_FORWARDED_PROTO",
            "",
        )

        if (
            peer not in self.trusted_proxies
            or protocol not in ("http", "https")
        ):
            request.META.pop(
                "HTTP_X_FORWARDED_PROTO",
                None,
            )

        return self.get_response(request)
