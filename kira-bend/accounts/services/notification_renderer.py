# MAKUTANONI_NOTIFICATION_RENDERER_V1

from html import escape
from django.conf import settings


def render_notification(event):
    payload = event.payload
    event_type = event.event_type

    base = settings.FRONTEND_BASE_URL.rstrip("/")

    rows = []
    action_label = ""
    action_url = ""

    if event_type == "LISTING_SUBMITTED_ADMIN":

        subject = (
            "Makutanoni - New advertisement awaiting review"
        )

        heading = "New advertisement awaiting review"

        introduction = (
            "A seller has submitted an advertisement "
            "for moderation on Makutanoni."
        )

        rows = [
            ("Advertisement ID", payload.get("listing_id")),
            ("Advertisement", payload.get("title")),
            ("Seller", payload.get("seller")),
            ("Category", payload.get("category")),
            (
                "Price",
                f"{payload.get('currency', '')} "
                f"{payload.get('price', '')}",
            ),
            (
                "Location",
                ", ".join(
                    str(payload[key])
                    for key in ("city", "region", "country")
                    if payload.get(key)
                ),
            ),
            ("Submitted", payload.get("submitted_at")),
            ("Status", "Awaiting moderation"),
        ]

        action_label = "Open management dashboard"
        action_url = f"{base}/management"

    elif event_type == "LISTING_SUBMITTED_SELLER":

        subject = "Your advertisement has been submitted"
        heading = "Advertisement received"

        introduction = (
            "Thank you for submitting your advertisement "
            "on Makutanoni. It is awaiting moderation."
        )

        rows = [
            ("Advertisement ID", payload.get("listing_id")),
            ("Advertisement", payload.get("title")),
            ("Status", "Awaiting moderation"),
        ]

        action_label = "Open seller workspace"
        action_url = f"{base}/dashboard"

    elif event_type == "ACCOUNT_VERIFIED_ADMIN":

        subject = "Makutanoni - New verified account"
        heading = "New verified customer"

        introduction = (
            "A new Makutanoni account has successfully "
            "completed email verification."
        )

        rows = [
            ("Account ID", payload.get("user_id")),
            ("Username", payload.get("username")),
            ("Email verification", "Completed"),
        ]

        action_label = "Open Makutanoni"
        action_url = base

    elif event_type == "ACCOUNT_WELCOME":

        subject = "Welcome to Makutanoni"
        heading = "Welcome to Makutanoni"

        introduction = (
            "Your email has been verified and your account "
            "is ready. You can now sign in and explore "
            "the marketplace."
        )

        action_label = "Sign in to Makutanoni"
        action_url = f"{base}/login"

    else:
        raise ValueError(
            "Unsupported notification event type."
        )

    rows = [
        (str(label), str(value))
        for label, value in rows
        if value is not None and str(value).strip()
    ]

    text_lines = [
        heading,
        "",
        introduction,
        "",
    ]

    for label, value in rows:
        text_lines.append(f"{label}: {value}")

    if action_url:
        text_lines.extend([
            "",
            f"{action_label}: {action_url}",
        ])

    text_lines.extend([
        "",
        "Makutanoni Marketplace",
        "The Watcher Enterprises",
        base,
    ])

    text_body = "\n".join(text_lines)

    html_rows = "".join(
        '<tr>'
        '<td style="padding:12px;color:#666;'
        'border-bottom:1px solid #eee;">'
        f'{escape(label)}</td>'
        '<td style="padding:12px;color:#111;'
        'border-bottom:1px solid #eee;">'
        f'{escape(value)}</td>'
        '</tr>'
        for label, value in rows
    )

    html_table = (
        '<table style="width:100%;'
        'border-collapse:collapse;">'
        f'{html_rows}</table>'
        if html_rows else ""
    )

    html_action = ""

    if action_url:
        html_action = (
            '<p style="margin:28px 0;">'
            f'<a href="{escape(action_url, quote=True)}" '
            'style="background:#111;color:#fff;'
            'padding:14px 22px;border-radius:6px;'
            'text-decoration:none;display:inline-block;">'
            f'{escape(action_label)}</a></p>'
        )

    html_body = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0;background:#f5f5f5;
                 font-family:Arial,sans-serif;color:#111;">
      <div style="max-width:600px;margin:24px auto;
                  background:#fff;padding:32px;">
        <div style="font-size:24px;font-weight:bold;
                    border-bottom:1px solid #eee;
                    padding-bottom:20px;">
          Makutanoni.
        </div>

        <h2 style="font-size:22px;margin-top:28px;">
          {escape(heading)}
        </h2>

        <p style="line-height:1.7;color:#444;">
          {escape(introduction)}
        </p>

        {html_table}
        {html_action}

        <div style="border-top:1px solid #eee;
                    padding-top:20px;margin-top:30px;
                    font-size:12px;color:#777;">
          Makutanoni Marketplace<br>
          The Watcher Enterprises<br>
          {escape(base)}
        </div>
      </div>
    </body>
    </html>
    """

    return {
        "subject": subject,
        "text": text_body,
        "html": html_body,
    }
