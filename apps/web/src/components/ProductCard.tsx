import { useRef } from "react";
import { Icon, ScrawlButton, TapeLabel, toast } from "@ecommerce/ui";
import type { Product } from "../data/catalog";
import { formatInrFromPaise } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";
import { PartIllustration } from "./PartIllustration";

interface ProductCardProps {
  product: Product;
  navigate: (route: AppRoute) => void;
}

export function ProductCard({ product, navigate }: ProductCardProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const addToCart = useStore((s) => s.addToCart);
  const toggleCompare = useStore((s) => s.toggleCompare);
  const compareIds = useStore((s) => s.compareIds);
  const isCompared = compareIds.includes(product.id);

  const stockLabel =
    product.stock <= 0
      ? "Out of stock"
      : product.stock <= 5
        ? `Low: ${product.stock} left`
        : "In stock";

  const handleAdd = async () => {
    addToCart(product.id, 1);
    toast.success(`Added ${product.name}`, {
      description: `${formatInrFromPaise(product.price_inr_paise)} (incl. GST estimate)`,
    });
    const motion = await import("../motion/gsapMotion");
    motion.flyStickerToBag(frameRef.current);
  };

  const handleCompare = () => {
    const result = toggleCompare(product.id);
    if (result === "full") {
      toast.error("Compare tray holds up to 3 parts", {
        description: "Remove one item on the Compare page before adding another.",
      });
    }
  };

  return (
    <article className="product-card m-card">
      <div className="product-card__media" ref={frameRef}>
        <a
          href={routeToHref({ name: "product", slug: product.slug })}
          className="product-card__img-link"
          onClick={(event) => {
            event.preventDefault();
            navigate({ name: "product", slug: product.slug });
          }}
        >
          <div className="m-frame product-card__frame">
            <PartIllustration
              kind={product.illustration}
              image={product.image}
              alt={product.image_alt}
            />
          </div>
        </a>

        <div className="product-card__tapes">
          <TapeLabel tone={product.stock <= 5 ? "orange" : "white"} className="m-text-5">
            {stockLabel}
          </TapeLabel>
          <TapeLabel tone="yellow" className="m-text-5">
            {product.logic_level === "both" ? "3.3V / 5V" : `${product.logic_level} logic`}
          </TapeLabel>
        </div>
      </div>

      <div className="product-card__body">
        <div className="product-card__meta m-text-5">
          <span>{product.category}</span>
          <span>{product.interfaces.slice(0, 3).join(" / ")}</span>
        </div>

        <h3 className="product-card__title m-text-6">
          <a
            href={routeToHref({ name: "product", slug: product.slug })}
            onClick={(event) => {
              event.preventDefault();
              navigate({ name: "product", slug: product.slug });
            }}
          >
            {product.name}
          </a>
        </h3>

        <p className="product-card__summary m-text-5">{product.summary}</p>

        <div className="product-card__price-row">
          <span className="product-card__price tabular-nums">{formatInrFromPaise(product.price_inr_paise)}</span>
          <span className="m-text-5 product-card__demo">DEMO INR &middot; {product.mpn}</span>
        </div>

        <div className="product-card__actions">
          <ScrawlButton
            variant="primary"
            icon="bag"
            disabled={product.stock <= 0}
            onClick={handleAdd}
          >
            {product.stock <= 0 ? "Out of stock" : "Add to cart"}
          </ScrawlButton>

          <button
            type="button"
            className="m-pill-toggle product-card__compare"
            aria-pressed={isCompared}
            onClick={handleCompare}
          >
            <Icon name="compare" size={16} />
            <span>{isCompared ? "Comparing" : "Compare"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
