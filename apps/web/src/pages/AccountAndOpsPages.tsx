import { FormEvent, useState } from "react";
import { AnimatedTabs, Icon, ScrawlButton, StatusBadge, TapeLabel, toast } from "@ecommerce/ui";
import { DEMO_SELLERS, DRAFT_LEGAL_BLOCKS } from "../data/catalog";
import { formatInrFromPaise } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";

export function AccountPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const demoUser = useStore((s) => s.demoUser);
  const signInDemo = useStore((s) => s.signInDemo);
  const signOutDemo = useStore((s) => s.signOutDemo);
  const savedAddresses = useStore((s) => s.savedAddresses);
  const addAddress = useStore((s) => s.addAddress);
  const savedKitIds = useStore((s) => s.savedKitIds);
  const setChatOpen = useStore((s) => s.setChatOpen);
  const sendChatPrompt = useStore((s) => s.sendChatPrompt);

  const [authMode, setAuthMode] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const [addrLabel, setAddrLabel] = useState("");
  const [addrPin, setAddrPin] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrLine, setAddrLine] = useState("");

  const handleAuth = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 6) {
      toast.error("Enter a valid email and a password of at least 6 characters");
      return;
    }
    signInDemo(email.trim(), name.trim() || "Maker Account");
    toast.success(authMode === "signin" ? "Signed into demo session" : "Created demo account");
    setPassword("");
  };

  const handleAddAddress = (event: FormEvent) => {
    event.preventDefault();
    if (!addrLabel.trim() || !/^[1-9][0-9]{5}$/.test(addrPin.trim()) || !addrCity.trim() || !addrLine.trim()) {
      toast.error("Enter label, 6-digit PIN, city, and address");
      return;
    }
    addAddress({
      label: addrLabel.trim(),
      fullName: demoUser.name,
      pinCode: addrPin.trim(),
      city: addrCity.trim(),
      addressLine: addrLine.trim(),
    });
    setAddrLabel("");
    setAddrPin("");
    setAddrCity("");
    setAddrLine("");
    toast.success("Saved address to demo profile");
  };

  return (
    <section className="subpage" aria-labelledby="account-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            ACCOUNT &amp; SAVED KITS (DEMO)
          </TapeLabel>
          <h1 id="account-title" className="m-text-2">
            Maker bench profile
          </h1>
          <p className="m-text-7 subpage__lead">
            Manage your demo sign-in session, Indian delivery addresses, and kits bookmarked from chat.
          </p>
        </div>
      </div>

      <div className="ops-grid">
        <div className="m-card ops-card">
          {demoUser.signedIn ? (
            <div className="account-signed-in">
              <StatusBadge tone="cobalt" icon="user">
                Signed in (Demo)
              </StatusBadge>
              <h2 className="m-text-3">{demoUser.name}</h2>
              <p className="m-text">{demoUser.email}</p>
              <div className="ops-actions">
                <ScrawlButton variant="primary" icon="package" onClick={() => navigate({ name: "orders" })}>
                  View orders
                </ScrawlButton>
                <ScrawlButton variant="secondary" onClick={signOutDemo}>
                  Sign out
                </ScrawlButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuth} className="ops-form">
              <AnimatedTabs
                items={[
                  { id: "signin", label: "Sign in" },
                  { id: "register", label: "Create account" },
                ]}
                value={authMode}
                onChange={setAuthMode}
                ariaLabel="Authentication mode"
                className="pdp-gallery__tabs"
              />

              {authMode === "register" ? (
                <div className="field-block">
                  <label htmlFor="acc-name" className="m-text-6">
                    Your name
                  </label>
                  <input
                    id="acc-name"
                    className="m-input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your Name"
                  />
                </div>
              ) : null}

              <div className="field-block">
                <label htmlFor="acc-email" className="m-text-6">
                  Email
                </label>
                <input
                  id="acc-email"
                  type="email"
                  className="m-input"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field-block">
                <label htmlFor="acc-pass" className="m-text-6">
                  Password (min 6 chars)
                </label>
                <input
                  id="acc-pass"
                  type="password"
                  className="m-input"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                />
              </div>

              <ScrawlButton type="submit" variant="primary" icon="arrow-right">
                {authMode === "signin" ? "Sign in (Demo)" : "Create demo account"}
              </ScrawlButton>
            </form>
          )}
        </div>

        <div className="m-card ops-card">
          <h2 className="m-text-3">Saved kits ({savedKitIds.length})</h2>
          {savedKitIds.length === 0 ? (
            <p className="m-text">
              Bookmark a kit proposal inside the assistant to keep its BOM handy for your next build.
            </p>
          ) : (
            <ul className="saved-kits-list">
              {savedKitIds.map((title) => (
                <li key={title} className="saved-kits-row">
                  <span className="m-text-6">{title}</span>
                  <button
                    type="button"
                    className="m-pill-toggle"
                    onClick={() => {
                      setChatOpen(true, null);
                      sendChatPrompt(title);
                    }}
                  >
                    Reopen in chat
                  </button>
                </li>
              ))}
            </ul>
          )}

          <h2 className="m-text-3 ops-subhead">Saved addresses ({savedAddresses.length})</h2>
          <ul className="saved-kits-list">
            {savedAddresses.map((addr) => (
              <li key={addr.id} className="saved-kits-row">
                <div>
                  <strong className="m-text-6">{addr.label}</strong>
                  <p className="m-text-5">
                    {addr.addressLine}, {addr.city} {addr.pinCode}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddAddress} className="ops-form ops-form--compact">
            <label htmlFor="addr-label" className="visually-hidden">Address label</label>
            <input
              id="addr-label"
              className="m-input"
              value={addrLabel}
              onChange={(event) => setAddrLabel(event.target.value)}
              placeholder="Label (e.g. College Lab)"
            />
            <div className="checkout-two-col">
              <input
                aria-label="PIN code"
                className="m-input tabular-nums"
                maxLength={6}
                value={addrPin}
                onChange={(event) => setAddrPin(event.target.value)}
                placeholder="6-digit PIN"
              />
              <input
                aria-label="City"
                className="m-input"
                value={addrCity}
                onChange={(event) => setAddrCity(event.target.value)}
                placeholder="City"
              />
            </div>
            <input
              aria-label="Street address"
              className="m-input"
              value={addrLine}
              onChange={(event) => setAddrLine(event.target.value)}
              placeholder="Street address"
            />
            <ScrawlButton type="submit" variant="yellow" icon="plus">
              Save address
            </ScrawlButton>
          </form>
        </div>
      </div>
    </section>
  );
}

export function SellerPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const updateSellerProduct = useStore((s) => s.updateSellerProduct);

  const [selectedSellerId, setSelectedSellerId] = useState(DEMO_SELLERS[0].id);
  const seller = DEMO_SELLERS.find((s) => s.id === selectedSellerId) ?? DEMO_SELLERS[0];
  const listings = products.filter((p) => p.seller_id === seller.id);
  const sellerSubOrders = orders.flatMap((o) =>
    o.subOrders
      .filter((sub) => sub.sellerId === seller.id)
      .map((sub) => ({ orderId: o.id, status: o.status, ...sub }))
  );

  return (
    <section className="subpage ops-dense" aria-labelledby="seller-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            MARKETPLACE-LITE SELLER WORKBENCH (DEMO)
          </TapeLabel>
          <h1 id="seller-title" className="m-text-2">
            Seller inventory &amp; sub-orders
          </h1>
          <p className="m-text-7 subpage__lead">
            Changes to stock or INR price here update the live storefront catalog and cart immediately.
          </p>
        </div>
      </div>

      <div className="m-card ops-seller-bar">
        <label htmlFor="seller-switch" className="m-text-6">
          Active demo seller
        </label>
        <select
          id="seller-switch"
          className="m-input"
          value={selectedSellerId}
          onChange={(event) => setSelectedSellerId(event.target.value)}
        >
          {DEMO_SELLERS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.city}, {s.commission_percent}% fee)
            </option>
          ))}
        </select>
        <StatusBadge tone="ink">
          Commission: {seller.commission_percent}%
        </StatusBadge>
      </div>

      <div className="m-card compare-table-wrap">
        <table className="compare-table">
          <thead>
            <tr>
              <th scope="col">SKU / Part</th>
              <th scope="col">Logic</th>
              <th scope="col">Demo Price (₹)</th>
              <th scope="col">Stock</th>
              <th scope="col">Specs Status</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((item) => (
              <tr key={item.id}>
                <td>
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
                  <div className="m-text-5">{item.sku}</div>
                </td>
                <td>{item.logic_level}</td>
                <td>
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    aria-label={`Price in rupees for ${item.name}`}
                    className="m-input tabular-nums ops-inline-input"
                    value={Math.round(item.price_inr_paise / 100)}
                    onChange={(event) => {
                      const rupees = Math.max(10, Number(event.target.value) || 10);
                      updateSellerProduct(item.id, { price_inr_paise: rupees * 100 });
                    }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    aria-label={`Stock for ${item.name}`}
                    className="m-input tabular-nums ops-inline-input"
                    value={item.stock}
                    onChange={(event) => {
                      const stock = Math.max(0, Number(event.target.value) || 0);
                      updateSellerProduct(item.id, { stock });
                    }}
                  />
                </td>
                <td>
                  {item.needs_verification ? (
                    <StatusBadge tone="orange">needs_verification</StatusBadge>
                  ) : (
                    <StatusBadge tone="cobalt">Cited</StatusBadge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="m-card ops-card">
        <h2 className="m-text-3">Seller sub-orders ({sellerSubOrders.length})</h2>
        {sellerSubOrders.length === 0 ? (
          <p className="m-text">
            No demo sub-orders routed to {seller.name} yet. Place a demo order in checkout to test sub-order splitting.
          </p>
        ) : (
          <ul className="saved-kits-list">
            {sellerSubOrders.map((sub) => (
              <li key={sub.orderId} className="saved-kits-row">
                <div>
                  <strong className="m-text-6">{sub.orderId}</strong>
                  <p className="m-text-5">
                    {sub.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}
                  </p>
                </div>
                <div className="ops-actions">
                  <StatusBadge>{sub.status}</StatusBadge>
                  <span className="tabular-nums m-text-6">{formatInrFromPaise(sub.subtotalPaise)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function AdminPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const products = useStore((s) => s.products);
  const guidedMode = useStore((s) => s.guidedMode);
  const setGuidedMode = useStore((s) => s.setGuidedMode);
  const markProductVerified = useStore((s) => s.markProductVerified);

  const unverified = products.filter((p) => p.needs_verification);

  return (
    <section className="subpage ops-dense" aria-labelledby="admin-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="orange" className="m-text-5">
            ADMIN OPERATIONS &amp; LAUNCH GATE
          </TapeLabel>
          <h1 id="admin-title" className="m-text-2">
            Provenance &amp; kill switches
          </h1>
          <p className="m-text-7 subpage__lead">
            Audit unverified specs, test Guided Mode fallback for chat, and review demo-data launch blockers.
          </p>
        </div>
      </div>

      <div className="ops-grid">
        <div className="m-card ops-card">
          <h2 className="m-text-3">Assistant runtime switches</h2>
          <p className="m-text">
            Force Guided Mode to verify that kit assembly works deterministically with zero LLM calls (Addendum A5.9).
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={guidedMode}
            className="m-pill-toggle"
            aria-pressed={guidedMode}
            onClick={() => {
              setGuidedMode(!guidedMode);
              toast.info(!guidedMode ? "Guided Mode enabled across chat" : "Conversational mode restored");
            }}
          >
            <Icon name="sliders" size={16} />
            <span>Guided Mode fallback: {guidedMode ? "ON" : "OFF"}</span>
          </button>

          <h2 className="m-text-3 ops-subhead">Launch gate blockers</h2>
          <ul className="saved-kits-list">
            <li className="saved-kits-row">
              <span className="m-text-5">Demo pricing &amp; stock rows (`is_demo`)</span>
              <StatusBadge tone="yellow">{products.filter((p) => p.is_demo).length} active</StatusBadge>
            </li>
            <li className="saved-kits-row">
              <span className="m-text-5">Specs flagged `needs_verification`</span>
              <StatusBadge tone={unverified.length > 0 ? "orange" : "ink"}>
                {unverified.length} open
              </StatusBadge>
            </li>
            <li className="saved-kits-row">
              <span className="m-text-5">Draft shipping / legal copy (`is_draft`)</span>
              <StatusBadge tone="yellow">3 blocks</StatusBadge>
            </li>
          </ul>
        </div>

        <div className="m-card ops-card">
          <h2 className="m-text-3">Spec verification queue ({unverified.length})</h2>
          {unverified.length === 0 ? (
            <p className="m-text">All catalog records currently visible have been marked reviewed in this session.</p>
          ) : (
            <ul className="saved-kits-list">
              {unverified.map((item) => (
                <li key={item.id} className="saved-kits-row">
                  <div>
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
                    <p className="m-text-5">Source: {item.spec_sources[0]?.label}</p>
                  </div>
                  <ScrawlButton
                    variant="cobalt"
                    icon="check"
                    onClick={() => {
                      markProductVerified(item.id);
                      toast.success(`Reviewed ${item.mpn}`);
                    }}
                  >
                    Mark reviewed
                  </ScrawlButton>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export function CreditsPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const products = useStore((s) => s.products);
  const photoProducts = products.filter((item) => Boolean(item.image));

  return (
    <section className="subpage" aria-labelledby="credits-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            ATTRIBUTIONS &amp; PROVENANCE
          </TapeLabel>
          <h1 id="credits-title" className="m-text-2">
            Sources, fonts &amp; media credits
          </h1>
          <p className="m-text-7 subpage__lead">
            Every technical spec, font license, open-licensed product photo, and SVG illustration attribution.
          </p>
        </div>
      </div>

      <div className="ops-grid">
        <div className="m-card ops-card">
          <h2 className="m-text-3">Design &amp; Typography Licenses</h2>
          <ul className="saved-kits-list">
            <li className="saved-kits-row">
              <div>
                <strong className="m-text-6">Scrawl Design System (8B)</strong>
                <p className="m-text-5">MIT License &middot; tokens, shapes, and motion gate adapted for electronics.</p>
              </div>
            </li>
            <li className="saved-kits-row">
              <div>
                <strong className="m-text-6">Playpen Sans, Host Grotesk &amp; Playwrite US Modern</strong>
                <p className="m-text-5">SIL Open Font License (OFL), self-hosted locally in /fonts/*.woff2.</p>
              </div>
            </li>
            <li className="saved-kits-row">
              <div>
                <strong className="m-text-6">Hardware Technical SVG Diagrams</strong>
                <p className="m-text-5">
                  Agent-generated Scrawl-style SVG illustrations (CC0 / Project Asset) for pinout diagrams and parts without open photos.
                </p>
              </div>
            </li>
          </ul>
          <ScrawlButton variant="primary" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Return to catalog
          </ScrawlButton>
        </div>

        <div className="m-card ops-card">
          <h2 className="m-text-3">Openly Licensed Product Photos ({photoProducts.length})</h2>
          <ul className="saved-kits-list">
            {photoProducts.map((item) => (
              <li key={item.id} className="saved-kits-row">
                <div>
                  <strong className="m-text-6">{item.name}</strong>
                  <p className="m-text-5">{item.image!.attributionText}</p>
                </div>
                <a href={item.image!.sourceUrl} target="_blank" rel="noreferrer" className="source-link m-text-5">
                  Source
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="m-card ops-card">
          <h2 className="m-text-3">Cited Manufacturer Datasheets ({products.length})</h2>
          <ul className="saved-kits-list">
            {products.map((item) => (
              <li key={item.id} className="saved-kits-row">
                <div>
                  <strong className="m-text-6">{item.name}</strong>
                  <p className="m-text-5">
                    {item.spec_sources[0]?.label} (retrieved {item.spec_sources[0]?.retrieved_at})
                  </p>
                </div>
                <a href={item.datasheet_url} target="_blank" rel="noreferrer" className="source-link m-text-5">
                  Source
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function LegalPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  return (
    <section className="subpage" aria-labelledby="legal-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="orange" className="m-text-5">
            DRAFT STORE POLICIES (NOT LEGAL ADVICE)
          </TapeLabel>
          <h1 id="legal-title" className="m-text-2">
            Shipping, returns &amp; terms
          </h1>
          <p className="m-text-7 subpage__lead">
            All policy wording below is marked DRAFT for demo operation until confirmed by the store owner.
          </p>
        </div>
      </div>

      <div className="legal-stack">
        {DRAFT_LEGAL_BLOCKS.map((block) => (
          <article key={block.title} className="m-card ops-card">
            <h2 className="m-text-3">{block.title}</h2>
            <p className="m-text">{block.body}</p>
          </article>
        ))}
      </div>

      <div className="legal-foot">
        <ScrawlButton variant="primary" icon="arrow-right" onClick={() => navigate({ name: "home" })}>
          Back to home
        </ScrawlButton>
      </div>
    </section>
  );
}
