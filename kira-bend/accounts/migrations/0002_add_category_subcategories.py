from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    # Compatibility record for an already-applied historical migration.
    # Original operations are unavailable; no database changes are made.
    operations = []
