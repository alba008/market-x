# MAKUTANONI_LEGACY_PASSWORD_RESET_SCHEMA_REPAIR_V1

from django.db import migrations


def ensure_password_reset_table(apps, schema_editor):

    model = apps.get_model(
        "accounts",
        "PasswordResetToken",
    )

    connection = schema_editor.connection

    table = model._meta.db_table

    with connection.cursor() as cursor:

        tables = set(
            connection.introspection.table_names(cursor)
        )

        if table in tables:

            columns = {
                column.name
                for column in (
                    connection.introspection
                    .get_table_description(cursor, table)
                )
            }

            required = {
                field.column
                for field in model._meta.local_fields
            }

            if not required <= columns:
                raise RuntimeError(
                    "Existing password reset table "
                    "has an incompatible schema."
                )

            print(
                "PASS: Existing legacy table preserved."
            )

            return

    schema_editor.create_model(model)

    print(
        "PASS: Missing legacy table created."
    )


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0006_notification_event"),
    ]

    operations = [
        migrations.RunPython(
            ensure_password_reset_table,
            reverse_code=migrations.RunPython.noop,
        ),
    ]
