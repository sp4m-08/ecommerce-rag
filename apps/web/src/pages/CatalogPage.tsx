import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, RuledSkeleton, ScrawlButton, TapeLabel } from "@ecommerce/ui";
import type { InterfaceKind, LogicLevel, ProductCategory } from "../data/catalog";
import type { AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";
import { ProductCard } from "../components/ProductCard";

const CATEGORIES: Array<"All" | ProductCategory> = [
  "All",
  "Microcontroller Boards",
  "Sensors",
  "Displays",
  "Communication",
  "Motor Drivers",
  "Power & Charging",
  "Level Shifters & Prototyping",
];

const LOGIC_OPTIONS: Array<"All" | LogicLevel> = ["All", "3.3V", "5V", "both"];
const INTERFACES: InterfaceKind[] = ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM", "1-Wire"];

export function CatalogPage({
  initialQuery = "",
  initialCategory,
  initialBoard,
  navigate,
}: {
  initialQuery?: string;
  initialCategory?: string;
  initialBoard?: string;
  navigate: (route: AppRoute) => void;
}) {
  const products = useStore((s) => s.products);
  const setChatOpen = useStore((s) => s.setChatOpen);

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<"All" | ProductCategory>(
    (CATEGORIES.find((c) => c === initialCategory) as "All" | ProductCategory) ?? "All"
  );
  const [logic, setLogic] = useState<"All" | LogicLevel>("All");
  const [selectedInterface, setSelectedInterface] = useState<"All" | InterfaceKind>("All");
  const [boardFilter, setBoardFilter] = useState<string>(initialBoard ?? "All");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPriceRupees, setMaxPriceRupees] = useState<number>(2500);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [viewState, setViewState] = useState<"ready" | "loading" | "error">("ready");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeExtraFilters =
    (logic !== "All" ? 1 : 0) +
    (selectedInterface !== "All" ? 1 : 0) +
    (boardFilter !== "All" ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (maxPriceRupees < 2500 ? 1 : 0);

  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (logic !== "All" && item.logic_level !== logic) return false;
      if (selectedInterface !== "All" && !item.interfaces.includes(selectedInterface)) return false;
      if (
        boardFilter !== "All" &&
        item.id !== boardFilter &&
        !item.compatible_boards.includes(boardFilter)
      ) {
        return false;
      }
      if (inStockOnly && item.stock <= 0) return false;
      if (item.price_inr_paise > maxPriceRupees * 100) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.mpn.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price_inr_paise - b.price_inr_paise);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price_inr_paise - a.price_inr_paise);
    }
    return list;
  }, [products, query, category, logic, selectedInterface, boardFilter, inStockOnly, maxPriceRupees, sortBy]);

  useEffect(() => {
    if (viewState !== "ready" || !gridRef.current || filtered.length === 0) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("../motion/gsapMotion").then((motion) => {
      if (cancelled || !gridRef.current) return;
      cleanup = motion.setupCatalogBatch(gridRef.current);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [viewState, filtered.length, category, logic, selectedInterface, boardFilter, sortBy]);

  const resetFilters = () => {
    setQuery("");
    setCategory("All");
    setLogic("All");
    setSelectedInterface("All");
    setBoardFilter("All");
    setInStockOnly(false);
    setMaxPriceRupees(2500);
    setSortBy("featured");
    setViewState("ready");
  };

  return (
    <section className="subpage" aria-labelledby="catalog-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            {initialQuery ? "SEARCH RESULTS" : "VERIFIED SPECS CATALOG"}
          </TapeLabel>
          <h1 id="catalog-title" className="m-text-2">
            Find the part that fits.
          </h1>
          <p className="m-text-7 subpage__lead">
            Filter by logic level, bus interface, board compatibility, or INR budget. Every electrical spec cites its
            manufacturer datasheet.
          </p>
        </div>

        <div className="subpage__head-actions">
          <ScrawlButton variant="primary" icon="chat" onClick={() => setChatOpen(true, null)}>
            Build my kit
          </ScrawlButton>
        </div>
      </div>

      <div className="catalog-controls m-card">
        <div className="catalog-search-row">
          <label htmlFor="catalog-search-input" className="visually-hidden">
            Search parts by name, MPN, or tag
          </label>
          <input
            id="catalog-search-input"
            className="m-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search ESP32, BME280, I2C OLED, LoRa, soil..."
          />

          <label htmlFor="catalog-sort-select" className="visually-hidden">
            Sort parts
          </label>
          <select
            id="catalog-sort-select"
            className="m-input catalog-sort"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            className="m-pill-toggle catalog-filter-toggle"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
          >
            <Icon name="sliders" size={16} />
            <span>
              {mobileFiltersOpen
                ? "Hide filters"
                : activeExtraFilters > 0
                  ? `Filters (${activeExtraFilters})`
                  : "Filters"}
            </span>
          </button>
        </div>

        <div className="filter-group filter-group--categories" role="group" aria-label="Category filter">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className="m-pill-toggle"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={`catalog-extra-filters ${mobileFiltersOpen ? "is-open" : ""}`}>
        <div className="filter-secondary">
          <div className="filter-group" role="group" aria-label="Logic level filter">
            <span className="m-text-5 filter-label">Logic:</span>
            {LOGIC_OPTIONS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                className="m-pill-toggle"
                aria-pressed={logic === lvl}
                onClick={() => setLogic(lvl)}
              >
                {lvl === "both" ? "3.3V & 5V" : lvl}
              </button>
            ))}
          </div>

          <div className="filter-group" role="group" aria-label="Interface filter">
            <span className="m-text-5 filter-label">Interface:</span>
            <button
              type="button"
              className="m-pill-toggle"
              aria-pressed={selectedInterface === "All"}
              onClick={() => setSelectedInterface("All")}
            >
              Any
            </button>
            {INTERFACES.map((iface) => (
              <button
                key={iface}
                type="button"
                className="m-pill-toggle"
                aria-pressed={selectedInterface === iface}
                onClick={() => setSelectedInterface(iface)}
              >
                {iface}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-tertiary">
          <label className="m-text-5 filter-inline" htmlFor="board-filter-select">
            Board fit:
            <select
              id="board-filter-select"
              className="m-input"
              value={boardFilter}
              onChange={(event) => setBoardFilter(event.target.value)}
            >
              <option value="All">All boards</option>
              <option value="prod-esp32-devkit">ESP32-WROOM-32 (3.3V)</option>
              <option value="prod-arduino-uno-r3">Arduino Uno Rev3 (5V)</option>
              <option value="prod-rpi-pico">Raspberry Pi Pico (3.3V)</option>
            </select>
          </label>

          <label className="m-text-5 filter-inline" htmlFor="max-price-range">
            Max price: ₹{maxPriceRupees}
            <input
              id="max-price-range"
              type="range"
              min={100}
              max={2500}
              step={50}
              value={maxPriceRupees}
              onChange={(event) => setMaxPriceRupees(Number(event.target.value))}
            />
          </label>

          <button
            type="button"
            className="m-pill-toggle"
            aria-pressed={inStockOnly}
            onClick={() => setInStockOnly(!inStockOnly)}
          >
            In stock only
          </button>

          <div className="filter-state-preview" role="group" aria-label="Preview UI states">
            <button
              type="button"
              className="m-pill-toggle"
              aria-pressed={viewState === "loading"}
              onClick={() => setViewState(viewState === "loading" ? "ready" : "loading")}
            >
              Loading state
            </button>
            <button
              type="button"
              className="m-pill-toggle"
              aria-pressed={viewState === "error"}
              onClick={() => setViewState(viewState === "error" ? "ready" : "error")}
            >
              Error state
            </button>
          </div>
        </div>
        </div>
      </div>

      <div className="catalog-toolbar">
        <span className="m-text-6 tabular-nums">
          {filtered.length} {filtered.length === 1 ? "component" : "components"} shown
        </span>
        <button type="button" className="m-link" onClick={resetFilters}>
          <span>Reset filters</span>
          <svg className="m-link__line" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 6c14-5 22 4 36 0s24-5 38 0 26 4 42-1" />
          </svg>
        </button>
      </div>

      {viewState === "loading" ? (
        <RuledSkeleton count={6} />
      ) : viewState === "error" ? (
        <div className="state-panel m-card" role="alert">
          <Icon name="warning" size={28} />
          <h2 className="m-text-3">Catalog feed could not refresh</h2>
          <p className="m-text">
            Simulated network timeout while loading live stock. Retry to reload the verified catalog.
          </p>
          <ScrawlButton variant="cobalt" icon="arrow-right" onClick={() => setViewState("ready")}>
            Retry catalog fetch
          </ScrawlButton>
        </div>
      ) : filtered.length === 0 ? (
        <div className="state-panel m-card">
          <Icon name="search" size={28} />
          <h2 className="m-text-3">No parts match these filters</h2>
          <p className="m-text">
            Try raising your INR cap, clearing the interface toggle, or describing the build in the assistant.
          </p>
          <div className="state-panel__actions">
            <ScrawlButton variant="yellow" onClick={resetFilters}>
              Clear all filters
            </ScrawlButton>
            <ScrawlButton variant="primary" icon="chat" onClick={() => setChatOpen(true, null)}>
              Ask kit assistant
            </ScrawlButton>
          </div>
        </div>
      ) : (
        <div className="product-grid" ref={gridRef}>
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} navigate={navigate} />
          ))}
        </div>
      )}
    </section>
  );
}
