from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("market", "0004_carlisting_moderation_status_carlisting_plate_number_and_more"),
    ]

    # Historical compatibility node.
    # Existing category columns are handled separately.
    operations = []
