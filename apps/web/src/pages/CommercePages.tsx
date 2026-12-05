import { FormEvent, useRef, useState } from "react";
import { Icon, InrTicker, ScrawlButton, StatusBadge, TapeLabel, toast } from "@ecommerce/ui";
import {
  DEMO_SELLERS,
  FREE_SHIPPING_THRESHOLD_PAISE,
  STANDARD_SHIPPING_PAISE,
} from "../data/catalog";
import { formatInrFromPaise, runClientCompatibilityCheck } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore, type DemoOrder } from "../store/useStore";
import { CompatBadgeList } from "../components/CompatBadgeList";
import { PartIllustration } from "../components/PartIllustration";

export function CartPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const updateQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const replaceCheaper = useStore((s) => s.replaceCartWithCheaperAlternatives);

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
    <section className="subpage" aria-labelledby="cart-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            YOUR BENCH CART (DEMO)
          </TapeLabel>
          <h1 id="cart-title" className="m-text-2">
            Short list, zero guesswork.
          </h1>
          <p className="m-text-7 subpage__lead">
            Every cart runs live compatibility checks before checkout and splits orders cleanly per seller.
          </p>
        </div>
      </div>

      {resolved.length === 0 ? (
        <div className="state-panel m-card">
          <Icon name="bag" size={28} />
          <h2 className="m-text-3">Your cart is empty</h2>
          <p className="m-text">Browse verified components or ask the kit assistant to build a tested BOM.</p>
          <ScrawlButton variant="cobalt" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Browse parts
          </ScrawlButton>
        </div>
      ) : (
        <div className="cart-page-grid">
          <div className="cart-page-items">
            <ul className="m-card cart-ruled-list">
              {resolved.map(({ product, qty }) => (
                <li key={product.id} className="cart-page-row">
                  <div className="cart-page-row__thumb m-frame">
                    <PartIllustration
                      kind={product.illustration}
                      image={product.image}
                      alt={product.image_alt}
                    />
                  </div>
                  <div className="cart-page-row__meta">
                    <a
                      href={routeToHref({ name: "product", slug: product.slug })}
                      className="m-text-6"
                      onClick={(event) => {
                        event.preventDefault();
                        navigate({ name: "product", slug: product.slug });
                      }}
                    >
                      {product.name}
                    </a>
                    <p className="m-text-5">
                      {product.seller_name} &middot; {product.logic_level} &middot; Stock {product.stock}
                    </p>
                  </div>
                  <div className="cart-row__controls">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label={`Decrease quantity of ${product.name}`}
                      onClick={() => updateQty(product.id, qty - 1)}
                    >
                      <Icon name="minus" size={16} />
                    </button>
                    <span className="tabular-nums m-text-6">{qty}</span>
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
                  <div className="tabular-nums m-text-6 cart-page-row__total">
                    {formatInrFromPaise(product.price_inr_paise * qty)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="cart-page-toolbar">
              <button
                type="button"
                className="m-pill-toggle"
                onClick={() => {
                  const count = replaceCheaper();
                  toast.info(
                    count > 0
                      ? `Swapped ${count} item(s) with cheaper alternatives.`
                      : "Already using the lowest-priced options in these categories."
                  );
                }}
              >
                <Icon name="sliders" size={16} />
                <span>Replace with cheaper alternatives</span>
              </button>
            </div>

            {compat ? (
              <div className="m-card cart-compat-card">
                <h2 className="m-text-3">Cart Compatibility Audit</h2>
                <CompatBadgeList issues={compat.issues} />
              </div>
            ) : null}
          </div>

          <aside className="m-card cart-summary-card" aria-label="Order summary">
            <h2 className="m-text-3">Summary</h2>
            <div className="cart-summary-rows">
              <div>
                <span>Subtotal (incl. 18% GST {formatInrFromPaise(gstIncludedPaise)})</span>
                <InrTicker paise={subtotalPaise} compact ghost={false} showChip={false} />
              </div>
              <div>
                <span>Shipping (DEMO threshold ₹1,499)</span>
                <span className="tabular-nums">
                  {shippingPaise === 0 ? "Free" : formatInrFromPaise(shippingPaise)}
                </span>
              </div>
              <div className="cart-summary-rows__total m-text-6">
                <span>Total</span>
                <InrTicker paise={subtotalPaise + shippingPaise} compact ghost showChip goodDirection="down" />
              </div>
            </div>
            <ScrawlButton variant="primary" icon="arrow-right" onClick={() => navigate({ name: "checkout" })}>
              Proceed to checkout
            </ScrawlButton>
          </aside>
        </div>
      )}

      {resolved.length > 0 ? (
        <div className="mobile-sticky-bar" role="region" aria-label="Mobile checkout bar">
          <div className="mobile-sticky-bar__price">
            <span className="m-text-5">Total</span>
            <strong className="tabular-nums m-text-6">
              {formatInrFromPaise(subtotalPaise + shippingPaise)}
            </strong>
          </div>
          <ScrawlButton variant="primary" icon="arrow-right" onClick={() => navigate({ name: "checkout" })}>
            Checkout
          </ScrawlButton>
        </div>
      ) : null}
    </section>
  );
}

export function CheckoutPage({ navigate }: { navigate: (route: AppRoute) => void }) {
  const cart = useStore((s) => s.cart);
  const products = useStore((s) => s.products);
  const demoUser = useStore((s) => s.demoUser);
  const savedAddresses = useStore((s) => s.savedAddresses);
  const placeDemoOrder = useStore((s) => s.placeDemoOrder);

  const firstAddress = savedAddresses[0];
  const [fullName, setFullName] = useState(demoUser.signedIn ? demoUser.name : "");
  const [email, setEmail] = useState(demoUser.signedIn ? demoUser.email : "");
  const [pinCode, setPinCode] = useState("");
  const [city, setCity] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"upi-demo" | "card-demo">("upi-demo");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const checkoutFormRef = useRef<HTMLFormElement>(null);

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

  const sellersInCart = [...new Set(resolved.map((r) => r.product.seller_id))].map(
    (sid) => DEMO_SELLERS.find((s) => s.id === sid)?.name ?? sid
  );

  const fillSavedAddress = () => {
    if (!firstAddress) return;
    setFullName(firstAddress.fullName);
    setEmail(demoUser.email);
    setPinCode(firstAddress.pinCode);
    setCity(firstAddress.city);
    setAddressLine(firstAddress.addressLine);
    setErrors({});
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = "Enter a recipient name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!/^[1-9][0-9]{5}$/.test(pinCode.trim())) nextErrors.pinCode = "Enter a valid 6-digit Indian PIN code.";
    if (!city.trim()) nextErrors.city = "Enter a city.";
    if (addressLine.trim().length < 5) nextErrors.addressLine = "Enter a street or lab address.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Check the highlighted checkout fields");
      return;
    }

    const order = placeDemoOrder({
      fullName: fullName.trim(),
      email: email.trim(),
      pinCode: pinCode.trim(),
      city: city.trim(),
      addressLine: addressLine.trim(),
      paymentMethod,
    });
    toast.success(`Demo order ${order.id} placed`);
    navigate({ name: "orders", orderId: order.id });
  };

  if (resolved.length === 0) {
    return (
      <section className="subpage" aria-labelledby="checkout-empty-title">
        <div className="state-panel m-card">
          <Icon name="bag" size={28} />
          <h1 id="checkout-empty-title" className="m-text-2">
            Nothing in your cart yet
          </h1>
          <p className="m-text">Add verified parts to the cart before starting checkout.</p>
          <ScrawlButton variant="cobalt" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Browse parts
          </ScrawlButton>
        </div>
      </section>
    );
  }

  return (
    <section className="subpage checkout-single" aria-labelledby="checkout-title">
      <div className="checkout-single__head">
        <TapeLabel tone="yellow" className="m-text-5">
          DEMO CHECKOUT (RAZORPAY TEST SIMULATION)
        </TapeLabel>
        <h1 id="checkout-title" className="m-text-2">
          Shipping &amp; GST summary
        </h1>
        <p className="m-text-7">
          Single-column checkout with Indian 6-digit PIN validation and seller sub-order splits.
        </p>
      </div>

      <form ref={checkoutFormRef} className="m-card checkout-form" onSubmit={handleSubmit} noValidate>
        <div className="checkout-form__top">
          <h2 className="m-text-3">Delivery details</h2>
          {firstAddress ? (
            <button type="button" className="m-pill-toggle" onClick={fillSavedAddress}>
              Use saved demo address
            </button>
          ) : null}
        </div>

        <div className="field-block">
          <label htmlFor="chk-name" className="m-text-6">
            Full name
          </label>
          <input
            id="chk-name"
            className="m-input"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your Name"
          />
          {errors.fullName ? (
            <p className="field-error m-text-5" role="alert">
              {errors.fullName}
            </p>
          ) : null}
        </div>

        <div className="field-block">
          <label htmlFor="chk-email" className="m-text-6">
            Email for GST invoice
          </label>
          <input
            id="chk-email"
            type="email"
            className="m-input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
          {errors.email ? (
            <p className="field-error m-text-5" role="alert">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="checkout-two-col">
          <div className="field-block">
            <label htmlFor="chk-pin" className="m-text-6">
              PIN code (6 digits)
            </label>
            <input
              id="chk-pin"
              inputMode="numeric"
              maxLength={6}
              className="m-input tabular-nums"
              value={pinCode}
              onChange={(event) => setPinCode(event.target.value)}
              placeholder="560001"
            />
            {errors.pinCode ? (
              <p className="field-error m-text-5" role="alert">
                {errors.pinCode}
              </p>
            ) : null}
          </div>

          <div className="field-block">
            <label htmlFor="chk-city" className="m-text-6">
              City
            </label>
            <input
              id="chk-city"
              className="m-input"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              placeholder="Bengaluru"
            />
            {errors.city ? (
              <p className="field-error m-text-5" role="alert">
                {errors.city}
              </p>
            ) : null}
          </div>
        </div>

        <div className="field-block">
          <label htmlFor="chk-address" className="m-text-6">
            Street / Campus address
          </label>
          <input
            id="chk-address"
            className="m-input"
            value={addressLine}
            onChange={(event) => setAddressLine(event.target.value)}
            placeholder="123 Demo Street"
          />
          {errors.addressLine ? (
            <p className="field-error m-text-5" role="alert">
              {errors.addressLine}
            </p>
          ) : null}
        </div>

        <fieldset className="checkout-pay-group">
          <legend className="m-text-6">Demo payment method (no real charge)</legend>
          <div className="checkout-pay-options">
            <label className="m-pill-toggle" htmlFor="pay-upi">
              <input
                id="pay-upi"
                type="radio"
                name="pay-method"
                checked={paymentMethod === "upi-demo"}
                onChange={() => setPaymentMethod("upi-demo")}
              />
              <span>UPI (Razorpay Demo)</span>
            </label>
            <label className="m-pill-toggle" htmlFor="pay-card">
              <input
                id="pay-card"
                type="radio"
                name="pay-method"
                checked={paymentMethod === "card-demo"}
                onChange={() => setPaymentMethod("card-demo")}
              />
              <span>Card (Razorpay Demo)</span>
            </label>
          </div>
        </fieldset>

        <div className="checkout-ruled-summary">
          <h2 className="m-text-3">Order &amp; seller breakdown</h2>
          <p className="m-text-5">
            Splits into {sellersInCart.length} sub-order(s): {sellersInCart.join(", ")}
          </p>
          <div className="cart-summary-rows">
            <div>
              <span>Items ({resolved.reduce((sum, i) => sum + i.qty, 0)})</span>
              <InrTicker paise={subtotalPaise} compact ghost={false} showChip={false} />
            </div>
            <div>
              <span>Included 18% GST</span>
              <span className="tabular-nums">{formatInrFromPaise(gstIncludedPaise)}</span>
            </div>
            <div>
              <span>Shipping (DEMO)</span>
              <span className="tabular-nums">
                {shippingPaise === 0 ? "Free" : formatInrFromPaise(shippingPaise)}
              </span>
            </div>
            <div className="cart-summary-rows__total m-text-6">
              <span>Payable Total</span>
              <InrTicker paise={subtotalPaise + shippingPaise} compact ghost={false} showChip={false} />
            </div>
          </div>
        </div>

        <div className="checkout-form__actions">
          <ScrawlButton type="submit" variant="primary" icon="check">
            Complete demo order
          </ScrawlButton>
          <ScrawlButton variant="secondary" icon="bag" onClick={() => navigate({ name: "cart" })}>
            Back to cart
          </ScrawlButton>
        </div>
      </form>

      <div className="mobile-sticky-bar" role="region" aria-label="Mobile order submission bar">
        <div className="mobile-sticky-bar__price">
          <span className="m-text-5">Payable (DEMO)</span>
          <strong className="tabular-nums m-text-6">
            {formatInrFromPaise(subtotalPaise + shippingPaise)}
          </strong>
        </div>
        <ScrawlButton
          variant="primary"
          icon="check"
          onClick={() => checkoutFormRef.current?.requestSubmit()}
        >
          Place order
        </ScrawlButton>
      </div>
    </section>
  );
}

const ORDER_STEPS: DemoOrder["status"][] = ["pending", "paid", "packed", "shipped", "delivered"];

export function OrdersPage({
  orderId,
  navigate,
}: {
  orderId?: string;
  navigate: (route: AppRoute) => void;
}) {
  const orders = useStore((s) => s.orders);
  const advanceOrderStatus = useStore((s) => s.advanceOrderStatus);

  const focusedOrder = orderId ? orders.find((o) => o.id === orderId) : orders[0];

  return (
    <section className="subpage" aria-labelledby="orders-title">
      <div className="subpage__head">
        <div>
          <TapeLabel tone="yellow" className="m-text-5">
            ORDERS &amp; FULFILLMENT (DEMO)
          </TapeLabel>
          <h1 id="orders-title" className="m-text-2">
            {orderId && focusedOrder ? `Order ${focusedOrder.id}` : "Your orders"}
          </h1>
          <p className="m-text-7 subpage__lead">
            Track seller sub-orders, GST summaries, and dispatch milestones from paid to delivered.
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="state-panel m-card">
          <Icon name="package" size={28} />
          <h2 className="m-text-3">No orders placed yet</h2>
          <p className="m-text">
            Add components to your cart and complete the demo checkout to inspect order confirmation and seller splits.
          </p>
          <ScrawlButton variant="cobalt" icon="arrow-right" onClick={() => navigate({ name: "catalog" })}>
            Browse parts
          </ScrawlButton>
        </div>
      ) : (
        <div className="orders-layout">
          {focusedOrder ? (
            <article className="m-card order-detail-card">
              <div className="order-detail-card__head">
                <div>
                  <StatusBadge tone="cobalt" icon="check">
                    {focusedOrder.status}
                  </StatusBadge>
                  <h2 className="m-text-3">{focusedOrder.id}</h2>
                  <p className="m-text-5">
                    {focusedOrder.fullName} &middot; {focusedOrder.addressLine}, {focusedOrder.city}{" "}
                    {focusedOrder.pinCode}
                  </p>
                </div>

                <ScrawlButton
                  variant="yellow"
                  icon="truck"
                  disabled={focusedOrder.status === "delivered"}
                  onClick={() => advanceOrderStatus(focusedOrder.id)}
                >
                  {focusedOrder.status === "delivered" ? "Delivered" : "Advance demo status"}
                </ScrawlButton>
              </div>

              <ol className="order-lifecycle" aria-label="Order lifecycle">
                {ORDER_STEPS.map((step) => {
                  const currentIdx = ORDER_STEPS.indexOf(focusedOrder.status);
                  const stepIdx = ORDER_STEPS.indexOf(step);
                  const reached = stepIdx <= currentIdx;
                  return (
                    <li key={step} className={`order-step ${reached ? "is-reached" : ""}`}>
                      <span className="order-step__dot">{stepIdx + 1}</span>
                      <span className="m-text-5">{step}</span>
                    </li>
                  );
                })}
              </ol>

              <div className="order-suborders">
                {focusedOrder.subOrders.map((sub) => (
                  <div key={sub.sellerId} className="order-suborder">
                    <div className="order-suborder__head">
                      <span className="m-text-6">{sub.sellerName}</span>
                      <span className="tabular-nums m-text-6">{formatInrFromPaise(sub.subtotalPaise)}</span>
                    </div>
                    <ul>
                      {sub.items.map((item) => (
                        <li key={item.productId} className="order-suborder__item m-text-5">
                          <span>
                            {item.qty}x {item.name}
                          </span>
                          <span className="tabular-nums">
                            {formatInrFromPaise(item.unitPricePaise * item.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="cart-summary-rows">
                <div>
                  <span>GST included (18%)</span>
                  <span className="tabular-nums">{formatInrFromPaise(focusedOrder.gstIncludedPaise)}</span>
                </div>
                <div>
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {focusedOrder.shippingPaise === 0 ? "Free" : formatInrFromPaise(focusedOrder.shippingPaise)}
                  </span>
                </div>
                <div className="cart-summary-rows__total m-text-6">
                  <span>Total paid (DEMO)</span>
                  <span className="tabular-nums">{formatInrFromPaise(focusedOrder.totalPaise)}</span>
                </div>
              </div>
            </article>
          ) : null}

          <aside className="m-card order-history-card" aria-label="Order history">
            <h2 className="m-text-3">Order history ({orders.length})</h2>
            <ul className="order-history-list">
              {orders.map((order) => (
                <li key={order.id}>
                  <a
                    href={routeToHref({ name: "orders", orderId: order.id })}
                    className={`order-history-row ${focusedOrder?.id === order.id ? "is-active" : ""}`}
                    onClick={(event) => {
                      event.preventDefault();
                      navigate({ name: "orders", orderId: order.id });
                    }}
                  >
                    <span className="m-text-6">{order.id}</span>
                    <span className="m-text-5">
                      {order.status} &middot; {formatInrFromPaise(order.totalPaise)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </section>
  );
}
