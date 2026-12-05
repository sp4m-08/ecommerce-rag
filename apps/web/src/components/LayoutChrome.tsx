import { useEffect, useRef, useState } from "react";
import { Icon, ScrawlButton, ScrawlLink } from "@ecommerce/ui";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";

interface ShellProps {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}

export function DemoStoreBanner({ navigate }: { navigate: (next: AppRoute) => void }) {
  return (
    <div className="demo-banner" role="region" aria-label="Demo store notice">
      <div className="demo-banner__inner m-text-5">
        <span className="m-badge m-badge--yellow">DEMO STORE</span>
        <span className="demo-banner__text">
          Datasheet specs cited<span className="demo-banner__extra"> from manufacturers</span>. Prices, stock, and checkout are non-production demo data.
        </span>
        <a
          href={routeToHref({ name: "credits" })}
          className="demo-banner__link"
          onClick={(event) => {
            event.preventDefault();
            navigate({ name: "credits" });
          }}
        >
          Sources &amp; credits
        </a>
      </div>
    </div>
  );
}

export function Header({ route, navigate }: ShellProps) {
  const cartCount = useStore((s) => s.cart.reduce((sum, item) => sum + item.qty, 0));
  const compareCount = useStore((s) => s.compareIds.length);
  const setCartDrawerOpen = useStore((s) => s.setCartDrawerOpen);
  const setChatOpen = useStore((s) => s.setChatOpen);

  const navRef = useRef<HTMLElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let travel = 0;

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      setScrolled(y > 8);
      if (delta === 0) return;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (y < 140 || travel < -12) {
        setHidden(false);
      } else if (travel > 12 && !navRef.current?.contains(document.activeElement)) {
        setHidden(true);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        openBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const goAndClose = (next: AppRoute) => {
    setMenuOpen(false);
    navigate(next);
  };

  const navItems: Array<{ label: string; route: AppRoute; active: boolean }> = [
    { label: "Catalog", route: { name: "catalog" }, active: route.name === "catalog" || route.name === "product" },
    { label: `Compare (${compareCount})`, route: { name: "compare" }, active: route.name === "compare" },
    { label: "Orders", route: { name: "orders" }, active: route.name === "orders" },
    { label: "Seller", route: { name: "seller" }, active: route.name === "seller" },
    { label: "Admin", route: { name: "admin" }, active: route.name === "admin" },
  ];

  return (
    <header
      id="nav"
      ref={navRef}
      data-scrolled={scrolled ? "" : undefined}
      data-hidden={hidden && !menuOpen ? "" : undefined}
    >
      <div className="nav-bar">
        <a
          className="nav-logo"
          href={routeToHref({ name: "home" })}
          aria-label="Solderly, back to home"
          onClick={(event) => {
            event.preventDefault();
            navigate({ name: "home" });
          }}
        >
          <span className="nav-logo__row">
            <img src="/favicon.png" alt="" width={26} height={26} className="nav-logo__icon" />
            <span className="m-text-3">Solderly</span>
          </span>
          <svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 6c18-4 30 3 48 0s34-4 66 1" />
          </svg>
        </a>

        <nav className="nav-links" aria-label="Primary">
          {navItems.map((item) => (
            <ScrawlLink
              key={item.label}
              href={routeToHref(item.route)}
              active={item.active}
              onClick={(event) => {
                event.preventDefault();
                navigate(item.route);
              }}
            >
              {item.label}
            </ScrawlLink>
          ))}
        </nav>

        <div className="nav-tools">
          <a
            className="nav-icon nav-search"
            href={routeToHref({ name: "search", query: "" })}
            aria-label="Search parts"
            onClick={(event) => {
              event.preventDefault();
              navigate({ name: "search", query: "" });
            }}
          >
            <Icon name="search" size={20} />
          </a>

          <a
            className="nav-icon nav-account"
            href={routeToHref({ name: "account" })}
            aria-label="Account and saved kits"
            onClick={(event) => {
              event.preventDefault();
              navigate({ name: "account" });
            }}
          >
            <Icon name="user" size={20} />
          </a>

          <button
            type="button"
            className="nav-icon nav-bag m-text-5"
            data-bag-target=""
            aria-label={`Open cart, ${cartCount} items`}
            onClick={() => setCartDrawerOpen(true)}
          >
            <Icon name="bag" size={20} />
            <span className="tabular-nums" aria-hidden="true">
              ({cartCount})
            </span>
          </button>

          <ScrawlButton
            variant="primary"
            icon="arrow-right"
            className="nav-cta"
            onClick={() => setChatOpen(true, null)}
          >
            Build my kit
          </ScrawlButton>

          <button
            ref={openBtnRef}
            type="button"
            className="m-pill-toggle nav-menu"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="nav-sheet"
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" size={18} />
            <span>Menu</span>
          </button>
        </div>
      </div>

      <div
        id="nav-sheet"
        className="nav-sheet"
        data-open={menuOpen ? "" : undefined}
        aria-hidden={!menuOpen}
        aria-label="Mobile navigation"
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="m-btn-3 nav-close"
          aria-label="Close menu"
          onClick={() => {
            setMenuOpen(false);
            openBtnRef.current?.focus();
          }}
        >
          <Icon name="close" size={20} />
        </button>

        <a
          className="m-text-2"
          href={routeToHref({ name: "catalog" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "catalog" });
          }}
        >
          Catalog
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "search", query: "" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "search", query: "" });
          }}
        >
          Search
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "compare" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "compare" });
          }}
        >
          Compare ({compareCount})
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "cart" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "cart" });
          }}
        >
          Cart ({cartCount})
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "orders" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "orders" });
          }}
        >
          Orders
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "account" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "account" });
          }}
        >
          Account
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "seller" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "seller" });
          }}
        >
          Seller
        </a>
        <a
          className="m-text-2"
          href={routeToHref({ name: "admin" })}
          onClick={(event) => {
            event.preventDefault();
            goAndClose({ name: "admin" });
          }}
        >
          Admin
        </a>

        <div className="nav-sheet__cta">
          <ScrawlButton
            variant="yellow"
            icon="arrow-right"
            onClick={() => {
              setMenuOpen(false);
              setChatOpen(true, null);
            }}
          >
            Build my kit
          </ScrawlButton>
        </div>
      </div>
    </header>
  );
}

export function Footer({ navigate }: { navigate: (next: AppRoute) => void }) {
  const setChatOpen = useStore((s) => s.setChatOpen);

  const footerLinks: Array<{ label: string; route: AppRoute }> = [
    { label: "Catalog", route: { name: "catalog" } },
    { label: "Search", route: { name: "search", query: "" } },
    { label: "Compare", route: { name: "compare" } },
    { label: "Orders", route: { name: "orders" } },
    { label: "Credits", route: { name: "credits" } },
    { label: "Policies (Draft)", route: { name: "legal" } },
  ];

  return (
    <footer id="footer">
      <a
        className="ft-logo"
        href={routeToHref({ name: "home" })}
        aria-label="Solderly, back to home"
        onClick={(event) => {
          event.preventDefault();
          navigate({ name: "home" });
        }}
      >
        <span className="nav-logo__row">
          <img src="/favicon.png" alt="" width={28} height={28} className="nav-logo__icon" />
          <span className="m-text-3">Solderly</span>
        </span>
        <span data-scrawl-motion="scrawl" style={{ "--scrawl-len": "117px" } as React.CSSProperties}>
          <svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 6c18-4 30 3 48 0s34-4 66 1" />
          </svg>
        </span>
      </a>

      <p className="m-text-6">Start with the project, not the part number.</p>

      <nav aria-label="Footer">
        {footerLinks.map((item) => (
          <ScrawlLink
            key={item.label}
            href={routeToHref(item.route)}
            onClick={(event) => {
              event.preventDefault();
              navigate(item.route);
            }}
          >
            {item.label}
          </ScrawlLink>
        ))}
      </nav>

      <div className="ft-cta">
        <ScrawlButton variant="primary" icon="arrow-right" onClick={() => setChatOpen(true, null)}>
          Build my kit
        </ScrawlButton>
      </div>

      <p className="ft-copy m-text-5">
        Working demo storefront. Design: <a href="https://8b.com/">8B</a> (MIT) &middot; Fonts: OFL.
      </p>
    </footer>
  );
}
