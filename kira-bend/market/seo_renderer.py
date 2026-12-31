# MAKUTANONI_UNIFIED_SEO_RENDERER_V1

import re
from pathlib import Path

from django.conf import settings
from django.utils.html import escape


def render_public_page(
    *,
    title,
    description,
    canonical,
    body_html,
):
    shell_path = Path(settings.MAKUTANONI_FRONTEND_SHELL)

    shell = shell_path.read_text(encoding="utf-8")

    root = '<div id="root"></div>'

    if shell.count(root) != 1:
        raise ValueError("Invalid frontend root element.")

    if shell.count("</head>") != 1:
        raise ValueError("Invalid frontend head element.")

    title_pattern = r"<title\b[^>]*>.*?</title>"

    shell, count = re.subn(
        title_pattern,
        lambda _: f"<title>{escape(title)}</title>",
        shell,
        flags=re.IGNORECASE | re.DOTALL,
    )

    if count != 1:
        raise ValueError("Expected exactly one page title.")

    metadata = {
        "description": description,
        "robots": "index, follow",
        "og:type": "website",
        "og:site_name": "Makutanoni",
        "og:title": title,
        "og:description": description,
        "og:url": canonical,
        "twitter:card": "summary",
    }

    tags = []

    for key, value in metadata.items():
        pattern = (
            r'<meta\b(?=[^>]*\b(?:name|property)\s*='
            r'["\']' + re.escape(key) + r'["\'])[^>]*>'
        )

        shell = re.sub(
            pattern,
            "",
            shell,
            flags=re.IGNORECASE,
        )

        attribute = (
            "property" if key.startswith("og:") else "name"
        )

        tags.append(
            f'<meta {attribute}="{escape(key)}" '
            f'content="{escape(value)}">'
        )

    shell = re.sub(
        r'<link\b(?=[^>]*\brel\s*=["\']canonical["\'])[^>]*>',
        "",
        shell,
        flags=re.IGNORECASE,
    )

    tags.append(
        f'<link rel="canonical" href="{escape(canonical)}">'
    )

    shell = shell.replace(
        "</head>",
        "\n".join(tags) + "\n</head>",
        1,
    )

    return shell.replace(
        root,
        f'<div id="root">{body_html}</div>',
        1,
    )
