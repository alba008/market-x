# MAKUTANONI_NOTIFICATION_OUTBOX_MIGRATION_V1

from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0005_unique_email_identity"),
    ]

    operations = [
        migrations.CreateModel(
            name="NotificationEvent",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "event_key",
                    models.CharField(
                        max_length=255,
                        unique=True,
                    ),
                ),
                (
                    "event_type",
                    models.CharField(
                        max_length=80,
                        db_index=True,
                    ),
                ),
                (
                    "recipient",
                    models.EmailField(
                        max_length=254,
                    ),
                ),
                (
                    "payload",
                    models.JSONField(
                        default=dict,
                        blank=True,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        max_length=20,
                        choices=[
                            ("PENDING", "Pending"),
                            ("PROCESSING", "Processing"),
                            ("SENT", "Sent"),
                            ("FAILED", "Failed"),
                        ],
                        default="PENDING",
                        db_index=True,
                    ),
                ),
                (
                    "attempts",
                    models.PositiveIntegerField(
                        default=0,
                    ),
                ),
                (
                    "next_attempt_at",
                    models.DateTimeField(
                        default=django.utils.timezone.now,
                    ),
                ),
                (
                    "locked_at",
                    models.DateTimeField(
                        null=True,
                        blank=True,
                    ),
                ),
                (
                    "claim_id",
                    models.UUIDField(
                        null=True,
                        blank=True,
                        editable=False,
                    ),
                ),
                (
                    "sent_at",
                    models.DateTimeField(
                        null=True,
                        blank=True,
                    ),
                ),
                (
                    "last_error",
                    models.CharField(
                        max_length=500,
                        blank=True,
                        default="",
                    ),
                ),
                (
                    "created_at",
                    models.DateTimeField(
                        auto_now_add=True,
                    ),
                ),
                (
                    "updated_at",
                    models.DateTimeField(
                        auto_now=True,
                    ),
                ),
            ],
            options={
                "ordering": ["created_at"],
                "indexes": [
                    models.Index(
                        fields=[
                            "status",
                            "next_attempt_at",
                        ],
                        name="acct_notif_due_idx",
                    ),
                ],
            },
        ),
    ]
