from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("market", "0004_carlisting_moderation_status_carlisting_plate_number_and_more"),
    ]

    # Compatibility for a historical migration already recorded
    # in the production database.
    # Spotlight fields are represented by the other 0005 migration.
    operations = []
