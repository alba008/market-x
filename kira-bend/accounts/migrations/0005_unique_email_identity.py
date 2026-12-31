# MAKUTANONI_UNIQUE_EMAIL_IDENTITY_V1

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0004_email_verification"),
    ]

    operations = [
        migrations.RunSQL(
            sql="""
                CREATE UNIQUE INDEX
                    makutanoni_auth_user_email_identity_uniq
                ON auth_user (
                    LOWER(BTRIM(email))
                )
                WHERE BTRIM(email) <> '';
            """,
            reverse_sql="""
                DROP INDEX
                    makutanoni_auth_user_email_identity_uniq;
            """,
        ),
    ]
