import { useCallback, useEffect, useState } from "react";

export type AppRoute =
  | { name: "home" }
  | { name: "catalog"; category?: string; board?: string }
  | { name: "search"; query: string }
  | { name: "product"; slug: string }
  | { name: "compare" }
  | { name: "cart" }
  | { name: "checkout" }
  | { name: "orders"; orderId?: string }
  | { name: "account" }
  | { name: "seller" }
  | { name: "admin" }
  | { name: "credits" }
  | { name: "legal" };

export function parseLocation(): AppRoute {
  // Support legacy hash URLs seamlessly by normalizing "#/..." into path segments.
  const rawHash = window.location.hash.replace(/^#\/?/, "");
  const path = window.location.pathname && window.location.pathname !== "/" ? window.location.pathname : rawHash ? `/${rawHash}` : "/";
  const searchParams = new URLSearchParams(window.location.search);

  if (path === "/" || path === "") return { name: "home" };
  if (path.startsWith("/catalog")) {
    return {
      name: "catalog",
      category: searchParams.get("category") ?? undefined,
      board: searchParams.get("board") ?? undefined,
    };
  }
  if (path.startsWith("/search")) {
    return { name: "search", query: searchParams.get("q") ?? "" };
  }
  if (path.startsWith("/product/")) {
    const slug = decodeURIComponent(path.slice("/product/".length));
    return slug ? { name: "product", slug } : { name: "catalog" };
  }
  if (path === "/product") return { name: "catalog" };
  if (path === "/compare") return { name: "compare" };
  if (path === "/cart") return { name: "cart" };
  if (path === "/checkout") return { name: "checkout" };
  if (path.startsWith("/orders/")) {
    const orderId = decodeURIComponent(path.slice("/orders/".length));
    return { name: "orders", orderId: orderId || undefined };
  }
  if (path === "/orders") return { name: "orders" };
  if (path === "/account") return { name: "account" };
  if (path === "/seller") return { name: "seller" };
  if (path === "/admin") return { name: "admin" };
  if (path === "/credits") return { name: "credits" };
  if (path === "/legal") return { name: "legal" };
  return { name: "home" };
}

export function routeToHref(route: AppRoute): string {
  switch (route.name) {
    case "home":
      return "/";
    case "catalog": {
      const params = new URLSearchParams();
      if (route.category) params.set("category", route.category);
      if (route.board) params.set("board", route.board);
      const qs = params.toString();
      return qs ? `/catalog?${qs}` : "/catalog";
    }
    case "search": {
      const params = new URLSearchParams();
      if (route.query) params.set("q", route.query);
      const qs = params.toString();
      return qs ? `/search?${qs}` : "/search";
    }
    case "product":
      return `/product/${encodeURIComponent(route.slug)}`;
    case "compare":
      return "/compare";
    case "cart":
      return "/cart";
    case "checkout":
      return "/checkout";
    case "orders":
      return route.orderId ? `/orders/${encodeURIComponent(route.orderId)}` : "/orders";
    case "account":
      return "/account";
    case "seller":
      return "/seller";
    case "admin":
      return "/admin";
    case "credits":
      return "/credits";
    case "legal":
      return "/legal";
  }
}

function routeTitle(route: AppRoute): string {
  switch (route.name) {
    case "home":
      return "Solderly: Conversational Electronics Components Store";
    case "catalog":
      return route.category ? `${route.category} | Solderly` : "Catalog | Solderly";
    case "search":
      return route.query ? `Search: ${route.query} | Solderly` : "Search | Solderly";
    case "product":
      return "Product Details | Solderly";
    case "compare":
      return "Compare Components | Solderly";
    case "cart":
      return "Cart | Solderly";
    case "checkout":
      return "Checkout | Solderly";
    case "orders":
      return route.orderId ? `Order ${route.orderId} | Solderly` : "Orders | Solderly";
    case "account":
      return "Account | Solderly";
    case "seller":
      return "Seller Portal | Solderly";
    case "admin":
      return "Verification Queue | Solderly";
    case "credits":
      return "Credits & Provenance | Solderly";
    case "legal":
      return "Policies (Draft) | Solderly";
  }
}

export function useAppRouter() {
  const [route, setRoute] = useState<AppRoute>(parseLocation);

  useEffect(() => {
    document.title = routeTitle(route);
  }, [route]);

  useEffect(() => {
    const onSync = () => setRoute(parseLocation());
    window.addEventListener("popstate", onSync);
    window.addEventListener("hashchange", onSync);
    return () => {
      window.removeEventListener("popstate", onSync);
      window.removeEventListener("hashchange", onSync);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const target = routeToHref(next);
    if (window.location.pathname + window.location.search !== target) {
      window.history.pushState(null, "", target);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  return { route, navigate };
}
