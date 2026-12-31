from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
    ("market", "0004_carlisting_moderation_status_carlisting_plate_number_and_more"),
    ]

    operations = [
        migrations.RunSQL(
            sql="""
            ALTER TABLE market_category
            ADD COLUMN IF NOT EXISTS parent_id bigint NULL;

            ALTER TABLE market_category
            ADD COLUMN IF NOT EXISTS icon varchar(80) NOT NULL DEFAULT '';

            ALTER TABLE market_category
            ADD COLUMN IF NOT EXISTS image varchar(100) NULL;

            ALTER TABLE market_category
            ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

            ALTER TABLE market_category
            ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

            CREATE INDEX IF NOT EXISTS market_category_parent_id_idx
            ON market_category(parent_id);

            CREATE INDEX IF NOT EXISTS market_category_is_active_idx
            ON market_category(is_active);

            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'market_category_parent_id_fk'
                ) THEN
                    ALTER TABLE market_category
                    ADD CONSTRAINT market_category_parent_id_fk
                    FOREIGN KEY (parent_id)
                    REFERENCES market_category(id)
                    DEFERRABLE INITIALLY DEFERRED;
                END IF;
            END $$;
            """,
            reverse_sql="""
            ALTER TABLE market_category DROP CONSTRAINT IF EXISTS market_category_parent_id_fk;
            DROP INDEX IF EXISTS market_category_parent_id_idx;
            DROP INDEX IF EXISTS market_category_is_active_idx;
            ALTER TABLE market_category DROP COLUMN IF EXISTS parent_id;
            ALTER TABLE market_category DROP COLUMN IF EXISTS icon;
            ALTER TABLE market_category DROP COLUMN IF EXISTS image;
            ALTER TABLE market_category DROP COLUMN IF EXISTS is_active;
            ALTER TABLE market_category DROP COLUMN IF EXISTS sort_order;
            """,
        )
    ]
