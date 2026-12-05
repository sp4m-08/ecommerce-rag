import { lazy, Suspense, useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Icon, ScrawlToaster } from "@ecommerce/ui";
import { CartDrawer } from "./components/CartDrawer";
import { DemoStoreBanner, Footer, Header } from "./components/LayoutChrome";
import { useAppRouter } from "./lib/router";
import { useStore } from "./store/useStore";
import { HomePage } from "./pages/HomePage";
import { CatalogPage } from "./pages/CatalogPage";
import { ProductPage } from "./pages/ProductPage";
import { ComparePage } from "./pages/ComparePage";
import { CartPage, CheckoutPage, OrdersPage } from "./pages/CommercePages";
import { AccountPage, AdminPage, CreditsPage, LegalPage, SellerPage } from "./pages/AccountAndOpsPages";

const LazyChatDock = lazy(() => import("./components/ChatDock"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

export function App() {
  const { route, navigate } = useAppRouter();
  const chatOpen = useStore((s) => s.chatOpen);
  const cartDrawerOpen = useStore((s) => s.cartDrawerOpen);
  const setChatOpen = useStore((s) => s.setChatOpen);
  const products = useStore((s) => s.products);
  const mainRef = useRef<HTMLElement>(null);

  const contextProductId =
    route.name === "product"
      ? products.find((p) => p.slug === route.slug)?.id ?? null
      : null;

  useEffect(() => {
    if (!mainRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("./motion/gsapMotion").then((motion) => {
      if (cancelled || !mainRef.current) return;
      cleanup = motion.animateRouteTransition(mainRef.current);
      motion.refreshMotionTriggers();
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [route.name]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="app-shell">
        <DemoStoreBanner navigate={navigate} />
        <Header route={route} navigate={navigate} />

        <main id="main" ref={mainRef}>
          {route.name === "home" && <HomePage navigate={navigate} />}
          {route.name === "catalog" && (
            <CatalogPage
              initialCategory={route.category}
              initialBoard={route.board}
              navigate={navigate}
            />
          )}
          {route.name === "search" && (
            <CatalogPage initialQuery={route.query} navigate={navigate} />
          )}
          {route.name === "product" && <ProductPage slug={route.slug} navigate={navigate} />}
          {route.name === "compare" && <ComparePage navigate={navigate} />}
          {route.name === "cart" && <CartPage navigate={navigate} />}
          {route.name === "checkout" && <CheckoutPage navigate={navigate} />}
          {route.name === "orders" && <OrdersPage orderId={route.orderId} navigate={navigate} />}
          {route.name === "account" && <AccountPage navigate={navigate} />}
          {route.name === "seller" && <SellerPage navigate={navigate} />}
          {route.name === "admin" && <AdminPage navigate={navigate} />}
          {route.name === "credits" && <CreditsPage navigate={navigate} />}
          {route.name === "legal" && <LegalPage navigate={navigate} />}
        </main>

        <Footer navigate={navigate} />
        <CartDrawer navigate={navigate} />

        {!chatOpen && !cartDrawerOpen ? (
          <div className="chat-fab-wrap">
            <div className="chat-fab-callout" aria-hidden="true">
              <span className="chat-fab-caption m-text-5">Build your kit here!</span>
              <svg
                className="chat-fab-arrow"
                viewBox="0 0 60 34"
                fill="none"
                aria-hidden="true"
              >
                <path d="M4 17C19 4 36 7 50 22" />
                <path d="M41 22.5L51 23.5L47.5 13.5" />
              </svg>
            </div>
            <button
              type="button"
              className="chat-fab"
              aria-label="Open AI kit assistant"
              title="Open AI kit assistant"
              onClick={() => setChatOpen(true, contextProductId)}
            >
              <Icon name="chat" size={24} />
            </button>
          </div>
        ) : null}

        {chatOpen ? (
          <Suspense fallback={<div className="chat-dock chat-dock--loading m-text-5">Opening kit assistant...</div>}>
            <LazyChatDock navigate={navigate} />
          </Suspense>
        ) : null}

        <ScrawlToaster />
      </div>
    </QueryClientProvider>
  );
}
