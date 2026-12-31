# MAKUTANONI_AUTH_RATE_LIMIT_MIGRATION_V1

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        (
            "accounts",
            "0007_repair_legacy_password_reset_table",
        ),
    ]

    operations = [
        migrations.CreateModel(
            name="AuthenticationRateLimit",
            fields=[
                (
                    "key",
                    models.CharField(
                        max_length=64,
                        primary_key=True,
                        editable=False,
                        serialize=False,
                    ),
                ),
                (
                    "count",
                    models.PositiveIntegerField(
                        default=0,
                    ),
                ),
                (
                    "expires_at",
                    models.DateTimeField(
                        db_index=True,
                    ),
                ),
                (
                    "updated_at",
                    models.DateTimeField(
                        auto_now=True,
                    ),
                ),
            ],
        ),
    ]
