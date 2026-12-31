from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0002_add_category_subcategories"),
        ("accounts", "0002_dealerprofile_updated_at_passwordresettoken_and_more"),
        ("accounts", "0002_dealerprofile_updated_at_userprofile"),
    ]

    operations = []
