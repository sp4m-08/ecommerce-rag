import { useEffect, useRef } from "react";
import { Icon, InrTicker, ScrawlButton, toast } from "@ecommerce/ui";
import { FREE_SHIPPING_THRESHOLD_PAISE, STANDARD_SHIPPING_PAISE } from "../data/catalog";
import { formatInrFromPaise, runClientCompatibilityCheck } from "../lib/compat";
import type { AppRoute } from "../lib/router";
import { useStore } from "../store/useStore";
import { CompatBadgeList } from "./CompatBadgeList";
import { PartIllustration } from "./PartIllustration";

export function CartDrawer({ navigate }: { navigate: (route: AppRoute) => void }) {
  const open = useStore((s) => s.cartDrawerOpen);
  const setOpen = useStore((s) => s.setCartDrawerOpen);
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const updateQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const replaceCheaper = useStore((s) => s.replaceCartWithCheaperAlternatives);

  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("../motion/gsapMotion").then((motion) => {
      if (cancelled || !drawerRef.current) return;
      cleanup = motion.animateCartDrawerEnter(drawerRef.current);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelled = true;
      cleanup?.();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, setOpen]);

  if (!open) return null;

  const resolved = cart
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      return product ? { product, qty: entry.qty } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotalPaise = resolved.reduce((sum, item) => sum + item.product.price_inr_paise * item.qty, 0);
  const shippingPaise =
    subtotalPaise === 0 || subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : STANDARD_SHIPPING_PAISE;
  const gstIncludedPaise = Math.round((subtotalPaise * 18) / 118);
  const compat = resolved.length ? runClientCompatibilityCheck(resolved) : null;

  return (
    <div className="drawer-backdrop" onClick={() => setOpen(false)}>
      <aside
        ref={drawerRef}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cart-drawer__head">
          <div>
            <p className="m-text-5">DEMO CART</p>
            <h2 className="m-text-3">Your Bench List</h2>
          </div>
          <button
            type="button"
            className="m-btn-3"
            aria-label="Close cart drawer"
            onClick={() => setOpen(false)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="cart-drawer__body">
          {resolved.length === 0 ? (
            <div className="empty-state">
              <p className="m-text-6">Your cart is empty.</p>
              <p className="m-text">
                Add parts from the catalog or ask the kit assistant to assemble a compatibility-checked BOM.
              </p>
              <ScrawlButton
                variant="cobalt"
                icon="arrow-right"
                onClick={() => {
                  setOpen(false);
                  navigate({ name: "catalog" });
                }}
              >
                Browse parts
              </ScrawlButton>
            </div>
          ) : (
            <>
              <ul className="cart-drawer__list">
                {resolved.map(({ product, qty }) => (
                  <li key={product.id} className="cart-row" data-cart-row="">
                    <div className="cart-row__thumb m-frame">
                      <PartIllustration
                        kind={product.illustration}
                        image={product.image}
                        alt={product.image_alt}
                      />
                    </div>
                    <div className="cart-row__info">
                      <a
                        href={`/product/${product.slug}`}
                        className="m-text-6 cart-row__name"
                        onClick={(event) => {
                          event.preventDefault();
                          setOpen(false);
                          navigate({ name: "product", slug: product.slug });
                        }}
                      >
                        {product.name}
                      </a>
                      <span className="m-text-5 tabular-nums">
                        {formatInrFromPaise(product.price_inr_paise)} each
                      </span>
                      <div className="cart-row__controls">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => updateQty(product.id, qty - 1)}
                        >
                          <Icon name="minus" size={16} />
                        </button>
                        <span className="tabular-nums m-text-6" aria-label="Quantity">
                          {qty}
                        </span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() => updateQty(product.id, qty + 1)}
                        >
                          <Icon name="plus" size={16} />
                        </button>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Remove ${product.name}`}
                          onClick={() => removeFromCart(product.id)}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="cart-drawer__alt">
                <button
                  type="button"
                  className="m-pill-toggle"
                  onClick={() => {
                    const count = replaceCheaper();
                    toast.info(
                      count > 0
                        ? `Swapped ${count} item(s) to lower-priced catalog alternatives.`
                        : "Already using the lowest-priced items in those categories."
                    );
                  }}
                >
                  <Icon name="sliders" size={16} />
                  <span>Swap for cheaper alternatives</span>
                </button>
              </div>

              {compat ? (
                <div className="cart-drawer__compat">
                  <p className="m-text-5">KIT COMPATIBILITY CHECK</p>
                  <CompatBadgeList issues={compat.issues} />
                </div>
              ) : null}
            </>
          )}
        </div>

        {resolved.length > 0 ? (
          <div className="cart-drawer__foot">
            <div className="cart-summary-rows m-text-5">
              <div>
                <span>Subtotal (incl. 18% GST {formatInrFromPaise(gstIncludedPaise)})</span>
                <InrTicker paise={subtotalPaise} compact ghost={false} showChip={false} />
              </div>
              <div>
                <span>Shipping (free above ₹1,499 demo rule)</span>
                <span className="tabular-nums">
                  {shippingPaise === 0 ? "Free" : formatInrFromPaise(shippingPaise)}
                </span>
              </div>
              <div className="cart-summary-rows__total m-text-6">
                <span>Total</span>
                <InrTicker paise={subtotalPaise + shippingPaise} compact ghost showChip goodDirection="down" />
              </div>
            </div>

            <div className="cart-drawer__actions">
              <ScrawlButton
                variant="primary"
                icon="arrow-right"
                onClick={() => {
                  setOpen(false);
                  navigate({ name: "checkout" });
                }}
              >
                Proceed to checkout
              </ScrawlButton>
              <ScrawlButton
                variant="secondary"
                icon="bag"
                onClick={() => {
                  setOpen(false);
                  navigate({ name: "cart" });
                }}
              >
                Full cart view
              </ScrawlButton>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
