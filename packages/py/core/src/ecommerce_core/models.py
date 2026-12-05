from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


class Category(Base):
    __tablename__ = "category"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), unique=True)
    products: Mapped[list["Product"]] = relationship(back_populates="category")


class Product(Base):
    __tablename__ = "product"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    category_id: Mapped[str] = mapped_column(ForeignKey("category.id"), index=True)
    name: Mapped[str] = mapped_column(String(240))
    description: Mapped[str] = mapped_column(Text())
    brand: Mapped[str | None] = mapped_column(String(160))
    mpn: Mapped[str | None] = mapped_column(String(160))
    price_inr_paise: Mapped[int | None] = mapped_column(Integer())
    stock: Mapped[int | None] = mapped_column(Integer())
    specs: Mapped[dict[str, object]] = mapped_column(JSONB, default=dict)
    spec_sources: Mapped[list[dict[str, object]]] = mapped_column(JSONB, default=list)
    needs_verification: Mapped[bool] = mapped_column(Boolean, default=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    category: Mapped[Category] = relationship(back_populates="products")
    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product", cascade="all, delete-orphan"
    )


class ProductImage(Base):
    __tablename__ = "product_image"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    product_id: Mapped[str] = mapped_column(
        ForeignKey("product.id", ondelete="CASCADE"), index=True
    )
    url: Mapped[str] = mapped_column(Text())
    source_url: Mapped[str] = mapped_column(Text())
    author: Mapped[str | None] = mapped_column(String(200))
    license: Mapped[str] = mapped_column(String(80))
    attribution_text: Mapped[str] = mapped_column(Text())
    product: Mapped[Product] = relationship(back_populates="images")
