import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatedTabs, Icon, ScrawlButton, StatusBadge, TapeLabel, toast } from "@ecommerce/ui";
import { checkCompatibilityWithApiFallback, formatInrFromPaise, type CompatReport } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";
import { CompatBadgeList } from "../components/CompatBadgeList";
import { PartIllustration } from "../components/PartIllustration";
import { ProductCard } from "../components/ProductCard";

const GALLERY_VIEWS: Array<{ id: "front" | "pinout" | "footprint"; label: string }> = [
  { id: "front", label: "Module view" },
  { id: "pinout", label: "Pinout & bus" },
  { id: "footprint", label: "Dimensions" },
];

export function ProductPage({
  slug,
  navigate,
}: {
  slug: string;
  navigate: (route: AppRoute) => void;
}) {
  const products = useStore((s) => s.products);
  const addToCart = useStore((s) => s.addToCart);
  const toggleCompare = useStore((s) => s.toggleCompare);
  const compareIds = useStore((s) => s.compareIds);
  const setChatOpen = useStore((s) => s.setChatOpen);

  const product = useMemo(() => products.find((item) => item.slug === slug), [products, slug]);
  const boards = useMemo(
    () => products.filter((item) => item.category === "Microcontroller Boards"),
    [products]
  );

  const [galleryView, setGalleryView] = useState<"front" | "pinout" | "footprint">("front");
  const [selectedBoardId, setSelectedBoardId] = useState<string>(boards[0]?.id ?? "prod-esp32-devkit");
  const [compatReport, setCompatReport] = useState<CompatReport | null>(null);
  const [checkingCompat, setCheckingCompat] = useState(false);

  const galleryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGalleryView("front");
  }, [slug]);

  useEffect(() => {
    if (!product || product.category === "Microcontroller Boards") {
      setCompatReport(null);
      return;
    }
    const board = boards.find((b) => b.id === selectedBoardId);
    if (!board) return;
    let cancelled = false;
    setCheckingCompat(true);
    checkCompatibilityWithApiFallback(board, [product]).then((report) => {
      if (cancelled) return;
      setCompatReport(report);
      setCheckingCompat(false);
    });
    return () => {
      cancelled = true;
    };
  }, [product, selectedBoardId, boards]);

  if (!product) {
    return (
      <section className="subpage" aria-labelledby="missing-product-title">
        <div className="state-panel m-card">
          <Icon name="warning" size={28} />
          <h1 id="missing-product-title" className="m-text-2">
            Part not found
          </h1>
          <p className="m-text">No verified component matches "{slug}" in this catalog.</p>
          <ScrawlButton variant="primary" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Back to catalog
          </ScrawlButton>
        </div>
      </section>
    );
  }

  const pairings = products
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        (product.compatible_boards.includes(candidate.id) ||
          candidate.compatible_boards.includes(product.id) ||
          candidate.id === "prod-bss138-shifter" ||
          candidate.id === "prod-breadboard-kit")
    )
    .slice(0, 3);

  const handleGallerySwitch = async (next: "front" | "pinout" | "footprint") => {
    setGalleryView(next);
    const motion = await import("../motion/gsapMotion");
    if (galleryRef.current) {
      motion.animateGallerySwap(galleryRef.current);
    }
  };

  const handleAdd = async () => {
    addToCart(product.id, 1);
    toast.success(`Added ${product.name}`, {
      description: formatInrFromPaise(product.price_inr_paise),
    });
    const motion = await import("../motion/gsapMotion");
    motion.flyStickerToBag(galleryRef.current);
  };

  const isCompared = compareIds.includes(product.id);

  return (
    <section className="subpage" aria-labelledby="pdp-title">
      <nav className="breadcrumb m-text-5" aria-label="Breadcrumb">
        <a
          href={routeToHref({ name: "catalog" })}
          onClick={(event) => {
            event.preventDefault();
            navigate({ name: "catalog" });
          }}
        >
          Catalog
        </a>
        <span aria-hidden="true">/</span>
        <a
          href={routeToHref({ name: "catalog", category: product.category })}
          onClick={(event) => {
            event.preventDefault();
            navigate({ name: "catalog", category: product.category });
          }}
        >
          {product.category}
        </a>
        <span aria-hidden="true">/</span>
        <span>{product.mpn}</span>
      </nav>

      <div className="pdp-hero">
        <div className="pdp-gallery">
          <div className="m-frame pdp-gallery__frame" ref={galleryRef}>
            <PartIllustration
              kind={product.illustration}
              image={product.image}
              alt={product.image_alt}
              view={galleryView}
            />
          </div>

          <AnimatedTabs
            items={GALLERY_VIEWS}
            value={galleryView}
            onChange={handleGallerySwitch}
            ariaLabel="Illustration views"
            className="pdp-gallery__tabs"
          />

          <p className="m-text-5 pdp-provenance">
            Image source: {product.image_provenance}
            {product.image ? (
              <>
                {" "}
                &middot;{" "}
                <a href={product.image.sourceUrl} target="_blank" rel="noreferrer">
                  Original source
                </a>
              </>
            ) : null}{" "}
            &middot;{" "}
            <a
              href={routeToHref({ name: "credits" })}
              onClick={(event) => {
                event.preventDefault();
                navigate({ name: "credits" });
              }}
            >
              View credits
            </a>
          </p>
        </div>

        <div className="pdp-info">
          <div className="pdp-badges">
            <TapeLabel tone={product.stock <= 5 ? "orange" : "yellow"} className="m-text-5">
              {product.stock <= 0 ? "Out of stock" : `${product.stock} in stock (DEMO)`}
            </TapeLabel>
            <StatusBadge tone="ink">
              {product.logic_level === "both" ? "3.3V & 5V logic" : `${product.logic_level} logic`}
            </StatusBadge>
            {product.needs_verification ? (
              <StatusBadge tone="orange" icon="warning">
                needs_verification
              </StatusBadge>
            ) : (
              <StatusBadge tone="cobalt" icon="check">
                Datasheet cited
              </StatusBadge>
            )}
          </div>

          <h1 id="pdp-title" className="m-text-2 pdp-title">
            {product.name}
          </h1>

          <p className="m-text-7">{product.summary}</p>

          <div className="pdp-price-box m-card">
            <div>
              <span className="pdp-price tabular-nums">{formatInrFromPaise(product.price_inr_paise)}</span>
              <p className="m-text-5">
                Includes {product.gst_percent}% GST estimate &middot; HSN {product.hsn_code} &middot; DEMO price
              </p>
            </div>
            <p className="m-text-5">Sold by: {product.seller_name}</p>
          </div>

          <div className="pdp-actions">
            <ScrawlButton variant="primary" icon="bag" disabled={product.stock <= 0} onClick={handleAdd}>
              {product.stock <= 0 ? "Out of stock" : "Add to cart"}
            </ScrawlButton>

            <ScrawlButton
              variant="cobalt"
              icon="chat"
              onClick={() => setChatOpen(true, product.id)}
            >
              Ask assistant about this part
            </ScrawlButton>

            <button
              type="button"
              className="m-pill-toggle"
              aria-pressed={isCompared}
              onClick={() => {
                const res = toggleCompare(product.id);
                if (res === "full") toast.error("Compare tray holds up to 3 parts");
              }}
            >
              <Icon name="compare" size={16} />
              <span>{isCompared ? "In compare" : "Compare"}</span>
            </button>
          </div>

          {product.category !== "Microcontroller Boards" ? (
            <div className="pdp-compat m-card">
              <div className="pdp-compat__head">
                <label htmlFor="pdp-board-select" className="m-text-6">
                  Check compatibility with your board
                </label>
                <select
                  id="pdp-board-select"
                  className="m-input"
                  value={selectedBoardId}
                  onChange={(event) => setSelectedBoardId(event.target.value)}
                >
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.name} ({board.logic_level})
                    </option>
                  ))}
                </select>
              </div>
              {checkingCompat ? (
                <p className="m-text-5">Running deterministic rules...</p>
              ) : compatReport ? (
                <CompatBadgeList issues={compatReport.issues} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="pdp-details-grid">
        <section className="m-card pdp-spec-card" aria-labelledby="specs-heading">
          <h2 id="specs-heading" className="m-text-3">
            Electrical &amp; Mechanical Specs
          </h2>
          <dl className="spec-table">
            <div className="spec-table__row">
              <dt>Operating Voltage</dt>
              <dd className="tabular-nums">
                {product.operating_voltage_min}V to {product.operating_voltage_max}V
              </dd>
            </div>
            <div className="spec-table__row">
              <dt>Logic Level</dt>
              <dd>{product.logic_level}</dd>
            </div>
            <div className="spec-table__row">
              <dt>Typical / Max Current</dt>
              <dd className="tabular-nums">
                {product.current_typical_ma} mA typ / {product.current_max_ma} mA max
              </dd>
            </div>
            <div className="spec-table__row">
              <dt>Interfaces</dt>
              <dd>{product.interfaces.join(", ")}</dd>
            </div>
            {product.i2c_addresses.length > 0 ? (
              <div className="spec-table__row">
                <dt>I2C Addresses</dt>
                <dd className="tabular-nums">{product.i2c_addresses.join(", ")}</dd>
              </div>
            ) : null}
            <div className="spec-table__row">
              <dt>Dimensions / Weight</dt>
              <dd className="tabular-nums">
                {product.dimensions_mm} mm &middot; {product.weight_g} g
              </dd>
            </div>
            {Object.entries(product.specs).map(([key, val]) => (
              <div className="spec-table__row" key={key}>
                <dt>{key}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="m-card pdp-spec-card" aria-labelledby="sources-heading">
          <h2 id="sources-heading" className="m-text-3">
            Datasheet &amp; Provenance
          </h2>
          <p className="m-text">
            Primary technical limits were extracted from the cited documents below on {product.spec_sources[0]?.retrieved_at}.
          </p>

          <ul className="source-list">
            {product.spec_sources.map((src) => (
              <li key={src.url} className="source-list__item">
                <a href={src.url} target="_blank" rel="noreferrer" className="m-text-6 source-link">
                  <span>{src.label}</span>
                  <Icon name="external" size={15} />
                </a>
                <p className="m-text-5">Fields taken: {src.fields_taken.join(", ")}</p>
              </li>
            ))}
          </ul>

          {product.libraries.length > 0 ? (
            <div className="pdp-libs">
              <p className="m-text-5">Verified libraries / ecosystems</p>
              <div className="pdp-libs__row">
                {product.libraries.map((lib) => (
                  <StatusBadge key={lib}>{lib}</StatusBadge>
                ))}
              </div>
            </div>
          ) : null}

          <a href={product.datasheet_url} target="_blank" rel="noreferrer" className="m-btn m-btn--yellow">
            <span>Open datasheet PDF</span>
            <Icon name="external" size={16} />
          </a>
        </section>
      </div>

      {pairings.length > 0 ? (
        <section className="pdp-pairings" aria-labelledby="pairings-heading">
          <h2 id="pairings-heading" className="m-text-3">
            Often paired in checked kits
          </h2>
          <div className="product-grid">
            {pairings.map((item) => (
              <ProductCard key={item.id} product={item} navigate={navigate} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mobile-sticky-bar" role="region" aria-label="Quick purchase actions">
        <div className="mobile-sticky-bar__price">
          <strong className="tabular-nums m-text-6">{formatInrFromPaise(product.price_inr_paise)}</strong>
          <span className="m-text-5">DEMO INR</span>
        </div>
        <div className="mobile-sticky-bar__btns">
          <ScrawlButton
            variant="primary"
            icon="bag"
            disabled={product.stock <= 0}
            onClick={handleAdd}
          >
            {product.stock <= 0 ? "Out" : "Add"}
          </ScrawlButton>
          <ScrawlButton
            variant="cobalt"
            icon="chat"
            aria-label="Ask assistant about this part"
            onClick={() => setChatOpen(true, product.id)}
          >
            Ask AI
          </ScrawlButton>
        </div>
      </div>
    </section>
  );
}
