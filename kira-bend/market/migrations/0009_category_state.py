from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("market", "0008_merge_production_history"),
        ("market", "0005_add_category_subcategories"),
        ("market", "0005_listing_spotlight_date_listing_spotlight_pinned"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.AddField(
                    model_name="category",
                    name="parent",
                    field=models.ForeignKey(
                        to="market.category",
                        on_delete=django.db.models.deletion.CASCADE,
                        null=True,
                        blank=True,
                        related_name="subcategories",
                    ),
                ),
                migrations.AddField(
                    model_name="category",
                    name="icon",
                    field=models.CharField(max_length=80, blank=True),
                ),
                migrations.AddField(
                    model_name="category",
                    name="image",
                    field=models.ImageField(
                        upload_to="categories/",
                        blank=True,
                        null=True,
                    ),
                ),
                migrations.AddField(
                    model_name="category",
                    name="is_active",
                    field=models.BooleanField(default=True),
                ),
                migrations.AddField(
                    model_name="category",
                    name="sort_order",
                    field=models.PositiveIntegerField(default=0),
                ),
                migrations.AddIndex(
                    model_name="category",
                    index=models.Index(
                        fields=["parent"],
                        name="market_category_parent_id_idx",
                    ),
                ),
                migrations.AddIndex(
                    model_name="category",
                    index=models.Index(
                        fields=["is_active"],
                        name="market_category_is_active_idx",
                    ),
                ),
                migrations.AlterModelOptions(
                    name="category",
                    options={
                        "ordering": ["parent__name", "sort_order", "name"],
                    },
                ),
            ],
        ),
    ]
