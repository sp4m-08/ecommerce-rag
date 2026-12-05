import { FormEvent, useCallback, useRef, useState } from "react";
import { Icon, ScrawlButton, ScrawlLink, StatusBadge, StickerFrame, TapeLabel } from "@ecommerce/ui";
import { DEMO_CONTACT, FAQ_ITEMS } from "../data/catalog";
import { formatInrFromPaise } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useDealtWall, useMarker, useStripMetrics, useTour } from "../motion/homeEngine1";
import { useStore } from "../store/useStore";
import { FeaturedBoardCloseup, PartIllustration } from "../components/PartIllustration";

const STEPS = [
  {
    num: 1,
    title: "Describe",
    desc: "Start with the project, controller, or INR budget instead of guessing part numbers.",
    kind: "esp32" as const,
    alt: "Step 1 workbench illustration of an ESP32 controller board",
  },
  {
    num: 2,
    title: "Pick",
    desc: "Compare datasheet-verified sensors, displays, and drivers side by side.",
    kind: "bme280" as const,
    alt: "Step 2 sensor breakout illustration of a BME280 module",
  },
  {
    num: 3,
    title: "Check",
    desc: "Deterministic rules catch 3.3V vs 5V mismatches, I2C clashes, and missing BMS boards.",
    kind: "bss138" as const,
    alt: "Step 3 illustration of a 4-channel BSS138 logic level shifter",
  },
  {
    num: 4,
    title: "Ship",
    desc: "Add the tested BOM to your cart in one click with GST breakdown and seller splits.",
    kind: "breadboard" as const,
    alt: "Step 4 illustration of a 400-point breadboard and jumper wire bundle",
  },
];

const IDEA_CHIPS = [
  "Weather station with OLED and 18650 cell",
  "Soil moisture sensor for ESP32 under ₹500",
  "Is BME280 compatible with Arduino Uno?",
  "Compare BME280 vs SHT31 vs DHT22",
];

const FEATURED_CALLOUTS = [
  {
    num: 1,
    title: "2.4 GHz Wi-Fi & BLE RF Shield",
    desc: "ESP32-WROOM-32 module with integrated PCB trace antenna. Peak RF transmit reaches ~350 mA.",
    x: 50,
    y: 20,
    cx: 200,
    cy: 96,
    rx: 88,
    ry: 38,
    pinLeft: "72%",
    pinTop: "16%",
  },
  {
    num: 2,
    title: "3.3V-Only GPIO Header",
    desc: "34 programmable GPIOs at 3.3V logic (not 5V tolerant). Pair 5V modules with a BSS138 level shifter.",
    x: 26,
    y: 52,
    cx: 102,
    cy: 265,
    rx: 32,
    ry: 120,
    pinLeft: "18%",
    pinTop: "52%",
  },
  {
    num: 3,
    title: "Dual 12-Bit SAR ADCs",
    desc: "Use ADC1 (GPIO32-GPIO39) for analog probes while Wi-Fi is active; ADC2 is reserved by the Wi-Fi radio.",
    x: 42,
    y: 62,
    cx: 165,
    cy: 299,
    rx: 42,
    ry: 38,
    pinLeft: "46%",
    pinTop: "62%",
  },
  {
    num: 4,
    title: "5V USB & 3.3V LDO Rail",
    desc: "Accepts 5V USB (500 mA min supply recommended) and regulates down to 3.0V-3.6V for the core.",
    x: 50,
    y: 84,
    cx: 200,
    cy: 420,
    rx: 68,
    ry: 46,
    pinLeft: "66%",
    pinTop: "82%",
  },
];

export function HomePage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const processRef = useRef<HTMLElement>(null);
  const featuredRef = useRef<HTMLElement>(null);
  const restocksRef = useRef<HTMLElement>(null);

  const products = useStore((s) => s.products);
  const setChatOpen = useStore((s) => s.setChatOpen);
  const sendChatPrompt = useStore((s) => s.sendChatPrompt);

  const [prompt, setPrompt] = useState("");
  const [activeCallout, setActiveCallout] = useState<number>(-1);

  const handleTourChange = useCallback((idx: number) => {
    setActiveCallout(idx);
  }, []);

  useDealtWall(rootRef);
  useStripMetrics(processRef);
  useTour(featuredRef, handleTourChange);
  useMarker(restocksRef);

  const restockRows = products.slice(0, 5);
  const featuredBoard = products.find((p) => p.id === "prod-esp32-devkit") ?? products[0];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const q = prompt.trim();
    if (!q) {
      setChatOpen(true, null);
      return;
    }
    setChatOpen(true, null);
    sendChatPrompt(q);
    setPrompt("");
  };

  return (
    <div ref={rootRef} className="home-root">
      {/* Screen 1 + 4-step horizontal sticky process strip (Engine 1) */}
      <section id="process" ref={processRef} aria-labelledby="hero-title">
        <div className="pr-stage">
          <div className="pr-track">
            <div className="pr-intro">
              <h1 id="hero-title" className="m-text-2">
                Make the
                <br />
                idea work.
              </h1>
              <p className="m-text-4 pr-script">Start with the project, not the part number.</p>
              <p className="m-text-7">
                Describe what you are building in plain English. We match datasheet-verified components, catch 3.3V/5V
                traps deterministically, and keep the BOM in budget.
              </p>

              <form className="home-prompt" onSubmit={handleSubmit}>
                <label htmlFor="home-project-prompt" className="m-text-5">
                  Project brief or compatibility question
                </label>
                <div className="home-prompt__row">
                  <input
                    id="home-project-prompt"
                    className="m-input"
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    placeholder="e.g. Soil moisture sensor for ESP32 under ₹500"
                    maxLength={280}
                  />
                  <ScrawlButton type="submit" variant="cobalt" icon="send">
                    Build my kit
                  </ScrawlButton>
                </div>
                <div className="home-idea-chips">
                  {IDEA_CHIPS.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      className="chat-quick-chip m-text-5"
                      onClick={() => {
                        setChatOpen(true, null);
                        sendChatPrompt(idea);
                      }}
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </form>

              <div className="pr-actions">
                <ScrawlButton variant="primary" icon="arrow-right" onClick={() => setChatOpen(true, null)}>
                  Build my kit
                </ScrawlButton>
                <ScrawlButton
                  variant="secondary"
                  icon="play"
                  onClick={() => navigate({ name: "catalog" })}
                >
                  Browse parts
                </ScrawlButton>
              </div>
            </div>

            <ol className="pr-steps" data-scrawl-items="">
              {STEPS.map((step) => (
                <li key={step.num} className="pr-step">
                  <span className="pr-num m-text-3">{step.num}</span>
                  <StickerFrame className="pr-photo">
                    <PartIllustration kind={step.kind} alt={step.alt} />
                  </StickerFrame>
                  <h2 className="m-text-6">{step.title}</h2>
                  <p className="m-text">{step.desc}</p>
                </li>
              ))}
            </ol>

            <svg className="pr-line" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 50C80 0 160 100 250 50S420 0 500 50 670 100 750 50 920 0 1000 50" />
            </svg>
          </div>
        </div>
      </section>

      {/* Featured board close-up with 4 numbered callouts */}
      <section id="featured" ref={featuredRef} aria-labelledby="featured-title">
        <div className="hv-head">
          <h2 id="featured-title" className="m-text-2">
            Pin-level
            <br />
            verified
          </h2>
          <div className="hv-head__copy">
            <p className="m-text-7">
              Every controller in the catalog carries real datasheet limits. Inspect the{" "}
              <a
                href={routeToHref({ name: "product", slug: featuredBoard.slug })}
                className="hv-board-link"
                onClick={(event) => {
                  event.preventDefault();
                  navigate({ name: "product", slug: featuredBoard.slug });
                }}
              >
                {featuredBoard.name}
              </a>{" "}
              across its four critical electrical zones.
            </p>
          </div>
        </div>

        <div className="hv-stage">
          <ol className="hv-list" data-scrawl-items="">
            {FEATURED_CALLOUTS.map((item, idx) => {
              const active = activeCallout === idx;
              return (
                <li
                  key={item.num}
                  className="hv-item"
                  data-x={item.x}
                  data-y={item.y}
                  data-active={active ? "" : undefined}
                >
                  <button
                    type="button"
                    className="hv-item__btn"
                    aria-pressed={active}
                    onClick={() => setActiveCallout(active ? -1 : idx)}
                  >
                    <span className="hv-num m-text-3">{item.num}</span>
                    <span className="hv-item__text">
                      <span className="m-text-6">{item.title}</span>
                      <span className="m-text">{item.desc}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="hv-frame">
            <div className="hv-zoom">
              <FeaturedBoardCloseup />
              <svg className="hv-marks" viewBox="0 0 400 500" aria-hidden="true">
                {FEATURED_CALLOUTS.map((item, idx) => (
                  <ellipse
                    key={item.num}
                    cx={item.cx}
                    cy={item.cy}
                    rx={item.rx}
                    ry={item.ry}
                    data-lit={activeCallout === idx ? "true" : undefined}
                  />
                ))}
              </svg>
              {FEATURED_CALLOUTS.map((item, idx) => (
                <button
                  key={item.num}
                  type="button"
                  className="hv-pin m-text-3"
                  style={{ left: item.pinLeft, top: item.pinTop }}
                  aria-label={`Inspect callout ${item.num}: ${item.title}`}
                  onClick={() => setActiveCallout(activeCallout === idx ? -1 : idx)}
                >
                  {item.num}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Restocks & New Arrivals: 5 rows from live catalog, highlighted yellow */}
      <section id="restocks" ref={restocksRef} aria-labelledby="restocks-title">
        <div className="ds-head">
          <h2 id="restocks-title" className="m-text-2">
            Restocks &amp;
            <br />
            new arrivals
          </h2>
          <p className="m-text-7">
            Current bench inventory with datasheet provenance and deterministic board compatibility.
          </p>
          <svg
            viewBox="0 0 120 50"
            aria-hidden="true"
            data-scrawl-motion="scrawl"
            style={{ "--scrawl-len": "143px" } as React.CSSProperties}
          >
            <path d="M4 10c30 4 70 12 100 30M88 42l18 0-6-16" />
          </svg>
        </div>

        <div className="ds-board">
          <ol className="ds-list" data-scrawl-items="">
            {restockRows.map((item, index) => (
              <li key={item.id} className="ds-row" data-next={index === 0 ? "" : undefined}>
                <span className="ds-date m-text-3">{item.restock_date}</span>
                <span className="m-text-6">{item.name}</span>
                <StatusBadge>{item.logic_level === "both" ? "3.3V/5V" : item.logic_level}</StatusBadge>
                <span className="ds-count m-text-5 tabular-nums">
                  {formatInrFromPaise(item.price_inr_paise)}
                </span>
                <ScrawlLink
                  href={routeToHref({ name: "product", slug: item.slug })}
                  onClick={(event) => {
                    event.preventDefault();
                    navigate({ name: "product", slug: item.slug });
                  }}
                >
                  Inspect part
                </ScrawlLink>
              </li>
            ))}
          </ol>
          <span className="ds-mark" aria-hidden="true" />
        </div>
      </section>

      {/* Questions: cobalt splash + native details */}
      <section id="faq" aria-labelledby="faq-title">
        <div
          className="fq-splash"
          data-scrawl-motion="slap"
          style={{ "--slap-rotate-from": "-8deg", "--slap-rotate-to": "0deg" } as React.CSSProperties}
        >
          <svg className="fq-bg" viewBox="0 0 420 420" preserveAspectRatio="none" aria-hidden="true">
            <path d="M376.1 189.1C374.8 212.9 360 241.4 349 273.7C338 306 342.2 335.1 321.2 350.5C300.1 366 270.7 337.5 243.7 350.9C216.7 364.3 213.5 424.5 186.3 417.5C159 410.5 129.6 346.4 107.3 315.9C84.9 285.3 86.4 287.2 74.5 264.7C62.6 242.3 51 232.1 47.9 203.6C44.7 175.1 42.3 145.6 58.7 122.3C75.2 99.1 103.6 101 130.3 87.5C157 74 170.4 66.2 192.3 54.8C214.1 43.4 215.7 29.1 239.7 30.7C263.6 32.2 289 37.8 312.1 62.7C335.2 87.5 342.5 129.8 355.3 155.1C368.1 180.4 377.4 165.4 376.1 189.1Z" />
          </svg>
          <h2 id="faq-title" className="m-text-2">
            Ask us
            <br />
            anything
          </h2>
          <svg
            className="fq-arrow"
            viewBox="0 0 90 40"
            aria-hidden="true"
            data-scrawl-motion="scrawl"
            style={{ "--scrawl-len": "118px" } as React.CSSProperties}
          >
            <path d="M4 30c24-14 46-18 76-14M66 4l14 12-14 12" />
          </svg>
          <ScrawlLink href={`mailto:${DEMO_CONTACT.email}`}>{DEMO_CONTACT.email}</ScrawlLink>
        </div>

        <div className="fq-list">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q}>
              <summary>
                <span className="m-text-6">{item.q}</span>
                <span className="m-btn-3" aria-hidden="true">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p className="m-text">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Say hi: giant poster + demo contact tapes */}
      <section id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title" className="ct-say m-text-2" style={{ "--len": 6 } as React.CSSProperties}>
          Say hi
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 1c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11z" />
          </svg>
        </h2>

        <ul className="ct-tapes" data-scrawl-items="">
          <li className="m-tape">
            <span className="m-text-5">Demo bench address</span>
            <span className="m-text-6">{DEMO_CONTACT.address}</span>
          </li>
          <li className="m-tape">
            <span className="m-text-5">Demo hours</span>
            <span className="m-text-6">{DEMO_CONTACT.hours}</span>
          </li>
          <li className="m-tape">
            <span className="m-text-5">Write (reserved demo domain)</span>
            <a className="m-text-6" href={`mailto:${DEMO_CONTACT.email}`}>
              {DEMO_CONTACT.email}
            </a>
          </li>
          <li className="m-tape">
            <span className="m-text-5">Call (demo placeholder)</span>
            <a className="m-text-6" href="tel:+910000000000">
              {DEMO_CONTACT.phone}
            </a>
          </li>
          <li className="m-tape">
            <span className="m-text-5">Kit requests (demo)</span>
            <a className="m-text-6" href={`mailto:${DEMO_CONTACT.kits_email}`}>
              {DEMO_CONTACT.kits_email}
            </a>
          </li>
        </ul>

        <StickerFrame className="ct-photo" tilt="3deg">
          <PartIllustration
            kind="arduino"
            alt="Workbench illustration showing an Arduino Uno board and test headers"
          />
        </StickerFrame>
      </section>
    </div>
  );
}
