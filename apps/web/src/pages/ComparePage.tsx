import { Icon, ScrawlButton, TapeLabel, toast } from "@ecommerce/ui";
import type { Product } from "../data/catalog";
import { formatInrFromPaise } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";
import { PartIllustration } from "../components/PartIllustration";

interface CompareSpecRow {
  label: string;
  render: (item: Product) => JSX.Element | string;
}

const COMPARE_SPEC_ROWS: CompareSpecRow[] = [
  {
    label: "Demo Price (INR)",
    render: (item) => (
      <span className="tabular-nums m-text-6">{formatInrFromPaise(item.price_inr_paise)}</span>
    ),
  },
  {
    label: "Logic Level",
    render: (item) => item.logic_level,
  },
  {
    label: "Operating Voltage",
    render: (item) => (
      <span className="tabular-nums">
        {item.operating_voltage_min}V to {item.operating_voltage_max}V
      </span>
    ),
  },
  {
    label: "Typical / Max Current",
    render: (item) => (
      <span className="tabular-nums">
        {item.current_typical_ma} mA / {item.current_max_ma} mA
      </span>
    ),
  },
  {
    label: "Interfaces",
    render: (item) => item.interfaces.join(", "),
  },
  {
    label: "I2C Addresses",
    render: (item) => (
      <span className="tabular-nums">
        {item.i2c_addresses.length ? item.i2c_addresses.join(", ") : "N/A"}
      </span>
    ),
  },
  {
    label: "Demo Stock",
    render: (item) => (
      <span className="tabular-nums">
        {item.stock > 0 ? `${item.stock} units` : "Out of stock"}
      </span>
    ),
  },
  {
    label: "Datasheet Provenance",
    render: (item) => (
      <a href={item.datasheet_url} target="_blank" rel="noreferrer" className="source-link">
        {item.spec_sources[0]?.label ?? "Datasheet"}
      </a>
    ),
  },
];

export function ComparePage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const products = useStore((s) => s.products);
  const compareIds = useStore((s) => s.compareIds);
  const toggleCompare = useStore((s) => s.toggleCompare);
  const clearCompare = useStore((s) => s.clearCompare);
  const addToCart = useStore((s) => s.addToCart);

  const selected = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const addable = products.filter((p) => !compareIds.includes(p.id));

  return (
    <section className="subpage" aria-labelledby="compare-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            SIDE-BY-SIDE SPEC TABLE
          </TapeLabel>
          <h1 id="compare-title" className="m-text-2">
            Compare components
          </h1>
          <p className="m-text-7 subpage__lead">
            Inspect operating voltage, logic level, bus interfaces, I2C addresses, and current draw across up to three
            parts.
          </p>
        </div>

        <div className="subpage__head-actions">
          {selected.length > 0 ? (
            <ScrawlButton variant="secondary" icon="trash" onClick={clearCompare}>
              Clear compare
            </ScrawlButton>
          ) : null}
          <ScrawlButton variant="primary" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Browse catalog
          </ScrawlButton>
        </div>
      </div>

      {selected.length < 3 ? (
        <div className="compare-picker m-card">
          <label htmlFor="compare-add-select" className="m-text-6">
            Add a part to compare ({selected.length}/3 selected)
          </label>
          <select
            id="compare-add-select"
            className="m-input"
            value=""
            onChange={(event) => {
              if (!event.target.value) return;
              toggleCompare(event.target.value);
            }}
          >
            <option value="">Choose a verified component...</option>
            {addable.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.logic_level})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {selected.length === 0 ? (
        <div className="state-panel m-card">
          <Icon name="compare" size={28} />
          <h2 className="m-text-3">No parts in your compare tray</h2>
          <p className="m-text">
            Pick up to three sensors, displays, or controller boards from the selector above or from the catalog.
          </p>
          <ScrawlButton variant="cobalt" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Pick parts from catalog
          </ScrawlButton>
        </div>
      ) : (
        <>
          <div className="compare-table-wrap m-card">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Specification</th>
                  {selected.map((item) => (
                    <th key={item.id} scope="col">
                      <div className="compare-head-cell">
                        <div className="compare-thumb m-frame">
                          <PartIllustration
                            kind={item.illustration}
                            image={item.image}
                            alt={item.image_alt}
                          />
                        </div>
                        <a
                          href={routeToHref({ name: "product", slug: item.slug })}
                          className="m-text-6"
                          onClick={(event) => {
                            event.preventDefault();
                            navigate({ name: "product", slug: item.slug });
                          }}
                        >
                          {item.name}
                        </a>
                        <div className="compare-head-actions">
                          <ScrawlButton
                            variant="yellow"
                            icon="bag"
                            onClick={() => {
                              addToCart(item.id, 1);
                              toast.success(`Added ${item.name} to cart`);
                            }}
                          >
                            Add
                          </ScrawlButton>
                          <button
                            type="button"
                            className="m-btn-3"
                            aria-label={`Remove ${item.name} from compare`}
                            onClick={() => toggleCompare(item.id)}
                          >
                            <Icon name="close" size={16} />
                          </button>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_SPEC_ROWS.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {selected.map((item) => (
                      <td key={item.id}>{row.render(item)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="compare-mobile-stack">
            <div className="compare-mobile-cards">
              {selected.map((item) => (
                <article key={item.id} className="m-card compare-mobile-part">
                  <div className="compare-thumb m-frame">
                    <PartIllustration
                      kind={item.illustration}
                      image={item.image}
                      alt={item.image_alt}
                    />
                  </div>
                  <div className="compare-mobile-part__body">
                    <a
                      href={routeToHref({ name: "product", slug: item.slug })}
                      className="m-text-6"
                      onClick={(event) => {
                        event.preventDefault();
                        navigate({ name: "product", slug: item.slug });
                      }}
                    >
                      {item.name}
                    </a>
                    <div className="compare-head-actions">
                      <ScrawlButton
                        variant="yellow"
                        icon="bag"
                        onClick={() => {
                          addToCart(item.id, 1);
                          toast.success(`Added ${item.name} to cart`);
                        }}
                      >
                        Add
                      </ScrawlButton>
                      <button
                        type="button"
                        className="m-btn-3"
                        aria-label={`Remove ${item.name} from compare`}
                        onClick={() => toggleCompare(item.id)}
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {COMPARE_SPEC_ROWS.map((row) => (
              <div key={row.label} className="m-card compare-mobile-spec">
                <h2 className="m-text-5 compare-mobile-spec__label">{row.label}</h2>
                <div className="compare-mobile-spec__vals">
                  {selected.map((item) => (
                    <div key={item.id} className="compare-mobile-spec__cell">
                      <span className="m-text-5 compare-mobile-spec__part">{item.mpn}</span>
                      <div className="m-text">{row.render(item)}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
