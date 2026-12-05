from ecommerce_core.db import Base
from ecommerce_core.models import Category, Product, ProductImage


def test_catalog_metadata_has_provenance_and_money_columns():
    assert {
        Category.__tablename__,
        Product.__tablename__,
        ProductImage.__tablename__,
    } <= Base.metadata.tables.keys()
    assert "price_inr_paise" in Product.__table__.columns
    assert "spec_sources" in Product.__table__.columns
