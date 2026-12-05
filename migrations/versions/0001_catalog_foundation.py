"""catalog foundation"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001_catalog_foundation"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "category",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("name", sa.String(160), nullable=False, unique=True),
    )
    op.create_table(
        "product",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("category_id", sa.String(64), sa.ForeignKey("category.id"), nullable=False),
        sa.Column("name", sa.String(240), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("brand", sa.String(160)),
        sa.Column("mpn", sa.String(160)),
        sa.Column("price_inr_paise", sa.Integer()),
        sa.Column("stock", sa.Integer()),
        sa.Column("specs", postgresql.JSONB(), nullable=False),
        sa.Column("spec_sources", postgresql.JSONB(), nullable=False),
        sa.Column("needs_verification", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_product_category_id", "product", ["category_id"])
    op.create_table(
        "product_image",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column(
            "product_id",
            sa.String(64),
            sa.ForeignKey("product.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("url", sa.Text(), nullable=False),
        sa.Column("source_url", sa.Text(), nullable=False),
        sa.Column("author", sa.String(200)),
        sa.Column("license", sa.String(80), nullable=False),
        sa.Column("attribution_text", sa.Text(), nullable=False),
    )
    op.create_index("ix_product_image_product_id", "product_image", ["product_id"])


def downgrade() -> None:
    op.drop_index("ix_product_image_product_id", table_name="product_image")
    op.drop_table("product_image")
    op.drop_index("ix_product_category_id", table_name="product")
    op.drop_table("product")
    op.drop_table("category")
