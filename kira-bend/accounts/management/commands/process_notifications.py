# MAKUTANONI_NOTIFICATION_MANAGEMENT_COMMAND_V1

from django.core.management.base import (
    BaseCommand,
    CommandError,
)
from django.db.models import Count
from django.utils import timezone

from accounts.models import NotificationEvent

from accounts.services.notifications import (
    administrative_recipient,
)

from accounts.services.notification_delivery import (
    process_notification_queue,
)


class Command(BaseCommand):

    help = (
        "Process Makutanoni business notifications "
        "or inspect notification queue health."
    )

    def add_arguments(self, parser):

        parser.add_argument(
            "--limit",
            type=int,
            default=10,
            help="Maximum notifications per execution.",
        )

        parser.add_argument(
            "--status",
            action="store_true",
            help="Inspect queue without sending emails.",
        )

    def show_queue_status(self):

        counts = {
            row["status"]: row["total"]
            for row in (
                NotificationEvent.objects
                .values("status")
                .annotate(total=Count("pk"))
            )
        }

        now = timezone.now()

        due = NotificationEvent.objects.filter(
            status=NotificationEvent.Status.PENDING,
            next_attempt_at__lte=now,
        ).count()

        self.stdout.write(
            "===== MAKUTANONI NOTIFICATION QUEUE ====="
        )

        for status in NotificationEvent.Status.values:

            self.stdout.write(
                f"{status}: {counts.get(status, 0)}"
            )

        self.stdout.write(f"DUE: {due}")

        self.stdout.write(
            f"TOTAL: {sum(counts.values())}"
        )

        if counts.get("FAILED", 0):

            self.stdout.write(
                self.style.WARNING(
                    "Attention: Failed notifications "
                    "require investigation."
                )
            )

    def handle(self, *args, **options):

        if options["status"]:
            self.show_queue_status()
            return

        limit = options["limit"]

        if not 1 <= limit <= 50:
            raise CommandError(
                "Limit must be between 1 and 50."
            )

        try:
            administrative_recipient()

        except Exception as exc:
            raise CommandError(
                "Administrative notification "
                "configuration is invalid."
            ) from exc

        result = process_notification_queue(
            limit=limit,
        )

        self.stdout.write(
            "===== NOTIFICATION PROCESSING RESULT ====="
        )

        for key, value in result.items():
            self.stdout.write(
                f"{key.upper()}: {value}"
            )

        if result["failed"] or result["abandoned_failed"]:

            self.stdout.write(
                self.style.WARNING(
                    "Some deliveries failed. "
                    "Inspect notification queue status."
                )
            )

        else:

            self.stdout.write(
                self.style.SUCCESS(
                    "Notification processing completed."
                )
            )
