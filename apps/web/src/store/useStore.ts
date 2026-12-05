import { create } from "zustand";
import {
  DEMO_SELLERS,
  FREE_SHIPPING_THRESHOLD_PAISE,
  KIT_TEMPLATES,
  PRODUCTS,
  STANDARD_SHIPPING_PAISE,
  type KitTemplate,
  type Product,
} from "../data/catalog";
import { runClientCompatibilityCheck, type CompatIssue, type CompatReport } from "../lib/compat";

export interface CartEntry {
  productId: string;
  qty: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  productIds?: string[];
  kit?: {
    title: string;
    summary: string;
    safetyNote?: string;
    items: { productId: string; qty: number; reason: string; optional?: boolean }[];
    compat: CompatReport;
  };
  compatIssues?: CompatIssue[];
  createdAt: string;
}

export interface OrderSubOrder {
  sellerId: string;
  sellerName: string;
  items: { productId: string; name: string; qty: number; unitPricePaise: number }[];
  subtotalPaise: number;
}

export interface DemoOrder {
  id: string;
  createdAt: string;
  status: "pending" | "paid" | "packed" | "shipped" | "delivered";
  paymentMethod: "upi-demo" | "card-demo";
  email: string;
  fullName: string;
  pinCode: string;
  city: string;
  addressLine: string;
  subtotalPaise: number;
  gstIncludedPaise: number;
  shippingPaise: number;
  totalPaise: number;
  subOrders: OrderSubOrder[];
  isDemo: true;
}

export interface DemoAddress {
  id: string;
  label: string;
  fullName: string;
  pinCode: string;
  city: string;
  addressLine: string;
}

interface StoreState {
  products: Product[];
  cart: CartEntry[];
  cartDrawerOpen: boolean;
  compareIds: string[];
  chatOpen: boolean;
  chatContextProductId: string | null;
  chatStreaming: boolean;
  guidedMode: boolean;
  messages: ChatMessage[];
  orders: DemoOrder[];
  demoUser: { email: string; name: string; signedIn: boolean };
  savedAddresses: DemoAddress[];
  savedKitIds: string[];

  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  addKitToCart: (items: { productId: string; qty: number }[]) => void;
  replaceCartWithCheaperAlternatives: () => number;

  toggleCompare: (productId: string) => "added" | "removed" | "full";
  clearCompare: () => void;

  setChatOpen: (open: boolean, contextProductId?: string | null) => void;
  setGuidedMode: (enabled: boolean) => void;
  sendChatPrompt: (prompt: string) => void;
  stopChatStream: () => void;
  runGuidedKitBuilder: (opts: { kitId: string; boardId: string; budgetRupees: number }) => void;
  clearChat: () => void;

  placeDemoOrder: (payload: {
    email: string;
    fullName: string;
    pinCode: string;
    city: string;
    addressLine: string;
    paymentMethod: "upi-demo" | "card-demo";
  }) => DemoOrder;
  advanceOrderStatus: (orderId: string) => void;

  signInDemo: (email: string, name: string) => void;
  signOutDemo: () => void;
  addAddress: (address: Omit<DemoAddress, "id">) => void;
  saveKitBookmark: (kitTitle: string) => void;

  updateSellerProduct: (productId: string, patch: { price_inr_paise?: number; stock?: number }) => void;
  markProductVerified: (productId: string) => void;
}

function buildKitPayload(
  template: KitTemplate,
  catalog: Product[],
  includeOptional = false
): NonNullable<ChatMessage["kit"]> {
  const chosen = template.items.filter((item) => includeOptional || !item.optional);
  const resolved = chosen
    .map((item) => {
      const product = catalog.find((p) => p.id === item.product_id);
      return product ? { product, qty: item.qty } : null;
    })
    .filter((entry): entry is { product: Product; qty: number } => entry !== null);

  const compat = runClientCompatibilityCheck(resolved);
  return {
    title: template.title,
    summary: template.project_summary,
    safetyNote: template.safety_note,
    items: chosen.map((item) => ({
      productId: item.product_id,
      qty: item.qty,
      reason: item.reason,
      optional: item.optional,
    })),
    compat,
  };
}

function matchAssistantReply(prompt: string, catalog: Product[], contextProductId: string | null): ChatMessage {
  const text = prompt.toLowerCase();
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // Handle direct "compare" requests cleanly.
  if (text.includes("compare")) {
    const dht = catalog.find((p) => p.id === "prod-dht22");
    const sht = catalog.find((p) => p.id === "prod-sht31");
    const bme = catalog.find((p) => p.id === "prod-bme280");
    const matched = [bme, sht, dht].filter((p): p is Product => Boolean(p));
    return {
      id,
      role: "assistant",
      text: "Here is how the BME280, SHT31-D, and DHT22 compare on supply rail, bus, and current draw. Open the Compare table to inspect every spec side by side.",
      productIds: matched.map((m) => m.id),
      createdAt: now,
    };
  }

  // Handle compatibility checks.
  if (text.includes("compatible") || text.includes("level shifter") || text.includes("uno") || text.includes("check")) {
    const mentionsUno = text.includes("uno") || text.includes("arduino") || text.includes("5v");
    const mentionsHcsr04 = text.includes("hc-sr04") || text.includes("ultrasonic");
    const mentionsBme = text.includes("bme280");
    const board = catalog.find((p) => p.id === (mentionsUno ? "prod-arduino-uno-r3" : "prod-esp32-devkit"))!;
    const sensor =
      catalog.find((p) =>
        mentionsHcsr04 ? p.id === "prod-hcsr04" : mentionsBme ? p.id === "prod-bme280" : p.id === contextProductId
      ) ?? catalog.find((p) => p.id === "prod-bme280")!;

    const report = runClientCompatibilityCheck(
      [
        { product: board, qty: 1 },
        { product: sensor, qty: 1 },
      ],
      board
    );
    const shifter = catalog.find((p) => p.id === "prod-bss138-shifter");
    return {
      id,
      role: "assistant",
      text: report.ok
        ? `Checked ${sensor.name} against ${board.name} using the deterministic compatibility rules:`
        : `Compatibility warning for ${sensor.name} on ${board.name}. Review the flagged rules below:`,
      compatIssues: report.issues,
      productIds: shifter ? [board.id, sensor.id, shifter.id] : [board.id, sensor.id],
      createdAt: now,
    };
  }

  // Handle soil / plant monitor kit intent.
  if (text.includes("soil") || text.includes("plant") || text.includes("irrigation")) {
    const kit = KIT_TEMPLATES.find((k) => k.id === "kit-soil-esp32")!;
    return {
      id,
      role: "assistant",
      text: "Built a compatibility-checked soil moisture kit with an ESP32 and capacitive probe (wired to ADC1 so Wi-Fi stays usable).",
      kit: buildKitPayload(kit, catalog, false),
      createdAt: now,
    };
  }

  // Handle weather station / 18650 / OLED kit intent.
  if (text.includes("weather") || text.includes("18650") || text.includes("oled") || text.includes("station")) {
    const kit = KIT_TEMPLATES.find((k) => k.id === "kit-weather-18650")!;
    return {
      id,
      role: "assistant",
      text: "Assembled a weather station BOM with BME280 + SSD1306 OLED (distinct I2C addresses 0x76 and 0x3C) and a protected TP4056 + DW01A 18650 charger.",
      kit: buildKitPayload(kit, catalog, false),
      createdAt: now,
    };
  }

  // Handle robot / ultrasonic / motor intent.
  if (text.includes("robot") || text.includes("motor") || text.includes("bot")) {
    const kit = KIT_TEMPLATES.find((k) => k.id === "kit-robot-uno")!;
    return {
      id,
      role: "assistant",
      text: "Put together a 5V obstacle-avoiding robot BOM pairing an Arduino Uno Rev3 with an L298N H-bridge motor driver and HC-SR04 ultrasonic ranger.",
      kit: buildKitPayload(kit, catalog, false),
      createdAt: now,
    };
  }

  // Handle LoRa / telemetry intent.
  if (text.includes("lora") || text.includes("telemetry") || text.includes("pico")) {
    const kit = KIT_TEMPLATES.find((k) => k.id === "kit-lora-pico")!;
    return {
      id,
      role: "assistant",
      text: "Matched a 3.3V Raspberry Pi Pico with the SX1278 LoRa Ra-02 (SPI) and SHT31-D sensor.",
      kit: buildKitPayload(kit, catalog, false),
      createdAt: now,
    };
  }

  // Fallback keyword search across cited catalog.
  const tokens = text.split(/\s+/).filter((t) => t.length > 2);
  const matches = catalog.filter((product) =>
    tokens.some(
      (tok) =>
        product.name.toLowerCase().includes(tok) ||
        product.category.toLowerCase().includes(tok) ||
        product.tags.some((tag) => tag.includes(tok))
    )
  );

  if (matches.length > 0) {
    return {
      id,
      role: "assistant",
      text: `Found ${Math.min(matches.length, 3)} matching catalog parts in stock. Open any card for datasheet sources or run a board compatibility check:`,
      productIds: matches.slice(0, 3).map((m) => m.id),
      createdAt: now,
    };
  }

  return {
    id,
    role: "assistant",
    text: "Tell me your microcontroller board, sensor goal, or INR budget (for example: 'soil moisture sensor for ESP32 under ₹500' or 'weather station with 18650'), or switch to Guided Mode to pick a verified template.",
    createdAt: now,
  };
}

export const useStore = create<StoreState>((set, get) => {
  let chatStreamTimer: number | null = null;
  return {
  products: PRODUCTS,
  cart: [],
  cartDrawerOpen: false,
  compareIds: ["prod-bme280", "prod-sht31"],
  chatOpen: false,
  chatContextProductId: null,
  chatStreaming: false,
  guidedMode: false,
  messages: [
    {
      id: "msg-welcome",
      role: "assistant",
      text: "Describe what you are building, your controller board, or your INR budget. Every pairing is verified against deterministic 3.3V/5V and I2C rules.",
      createdAt: "Now",
    },
  ],
  orders: [],
  demoUser: {
    email: "maker@example.com",
    name: "Demo Maker",
    signedIn: false,
  },
  savedAddresses: [
    {
      id: "addr-demo-1",
      label: "Lab Bench (Demo)",
      fullName: "Demo Maker",
      pinCode: "560038",
      city: "Bengaluru",
      addressLine: "123 Demo Street, Indiranagar",
    },
  ],
  savedKitIds: [],

  setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),

  addToCart: (productId, qty = 1) =>
    set((state) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) return state;
      const existing = state.cart.find((item) => item.productId === productId);
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.productId === productId
              ? { ...item, qty: Math.min(product.stock, item.qty + qty) }
              : item
          ),
        };
      }
      return {
        cart: [...state.cart, { productId, qty: Math.min(product.stock, qty) }],
      };
    }),

  updateCartQty: (productId, qty) =>
    set((state) => {
      const product = state.products.find((p) => p.id === productId);
      if (qty <= 0) {
        return { cart: state.cart.filter((item) => item.productId !== productId) };
      }
      const cap = product ? product.stock : qty;
      return {
        cart: state.cart.map((item) =>
          item.productId === productId ? { ...item, qty: Math.min(cap, qty) } : item
        ),
      };
    }),

  removeFromCart: (productId) =>
    set((state) => ({
      cart: state.cart.filter((item) => item.productId !== productId),
    })),

  clearCart: () => set({ cart: [] }),

  addKitToCart: (items) =>
    set((state) => {
      const next = [...state.cart];
      for (const entry of items) {
        const product = state.products.find((p) => p.id === entry.productId);
        if (!product || product.stock <= 0) continue;
        const found = next.find((item) => item.productId === entry.productId);
        if (found) {
          found.qty = Math.min(product.stock, found.qty + entry.qty);
        } else {
          next.push({ productId: entry.productId, qty: Math.min(product.stock, entry.qty) });
        }
      }
      return { cart: next, cartDrawerOpen: true, chatOpen: false };
    }),

  replaceCartWithCheaperAlternatives: () => {
    let swapped = 0;
    set((state) => {
      const nextCart = state.cart.map((entry) => {
        const current = state.products.find((p) => p.id === entry.productId);
        if (!current) return entry;
        const cheaper = state.products
          .filter(
            (candidate) =>
              candidate.id !== current.id &&
              candidate.category === current.category &&
              candidate.stock > 0 &&
              candidate.price_inr_paise < current.price_inr_paise
          )
          .sort((a, b) => a.price_inr_paise - b.price_inr_paise)[0];
        if (!cheaper) return entry;
        swapped += 1;
        return { productId: cheaper.id, qty: Math.min(cheaper.stock, entry.qty) };
      });
      return { cart: nextCart };
    });
    return swapped;
  },

  toggleCompare: (productId) => {
    const current = get().compareIds;
    if (current.includes(productId)) {
      set({ compareIds: current.filter((id) => id !== productId) });
      return "removed";
    }
    if (current.length >= 3) {
      return "full";
    }
    set({ compareIds: [...current, productId] });
    return "added";
  },

  clearCompare: () => set({ compareIds: [] }),

  setChatOpen: (open, contextProductId) =>
    set((state) => ({
      chatOpen: open,
      chatContextProductId:
        contextProductId !== undefined ? contextProductId : state.chatContextProductId,
    })),

  setGuidedMode: (enabled) => set({ guidedMode: enabled }),

  sendChatPrompt: (prompt) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    if (chatStreamTimer !== null) {
      window.clearTimeout(chatStreamTimer);
      chatStreamTimer = null;
    }
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      createdAt: now,
    };
    set((state) => ({
      messages: [...state.messages, userMsg],
      chatStreaming: true,
    }));

    chatStreamTimer = window.setTimeout(() => {
      chatStreamTimer = null;
      const { products, chatContextProductId } = get();
      const reply = matchAssistantReply(trimmed, products, chatContextProductId);
      set((state) => ({
        messages: [...state.messages, reply],
        chatStreaming: false,
      }));
    }, 320);
  },

  stopChatStream: () => {
    if (chatStreamTimer !== null) {
      window.clearTimeout(chatStreamTimer);
      chatStreamTimer = null;
    }
    set({ chatStreaming: false });
  },

  runGuidedKitBuilder: ({ kitId }) => {
    const template = KIT_TEMPLATES.find((k) => k.id === kitId) ?? KIT_TEMPLATES[0];
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const msg: ChatMessage = {
      id: `guided-${Date.now()}`,
      role: "assistant",
      text: `Guided Mode assembled "${template.title}" with zero LLM calls, checked against deterministic compatibility rules.`,
      kit: buildKitPayload(template, get().products, true),
      createdAt: now,
    };
    set((state) => ({ messages: [...state.messages, msg] }));
  },

  clearChat: () => {
    if (chatStreamTimer !== null) {
      window.clearTimeout(chatStreamTimer);
      chatStreamTimer = null;
    }
    set({
      chatStreaming: false,
      messages: [
        {
          id: "msg-welcome-reset",
          role: "assistant",
          text: "Cleared the thread. Tell me what you are building next.",
          createdAt: "Now",
        },
      ],
    });
  },

  placeDemoOrder: (payload) => {
    const state = get();
    const bySeller = new Map<string, OrderSubOrder>();
    let subtotalPaise = 0;

    for (const item of state.cart) {
      const product = state.products.find((p) => p.id === item.productId);
      if (!product) continue;
      const lineTotal = product.price_inr_paise * item.qty;
      subtotalPaise += lineTotal;
      const seller = DEMO_SELLERS.find((s) => s.id === product.seller_id);
      const existingSub = bySeller.get(product.seller_id) ?? {
        sellerId: product.seller_id,
        sellerName: seller?.name ?? product.seller_name,
        items: [],
        subtotalPaise: 0,
      };
      existingSub.items.push({
        productId: product.id,
        name: product.name,
        qty: item.qty,
        unitPricePaise: product.price_inr_paise,
      });
      existingSub.subtotalPaise += lineTotal;
      bySeller.set(product.seller_id, existingSub);
    }

    const shippingPaise =
      subtotalPaise === 0 || subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE
        ? 0
        : STANDARD_SHIPPING_PAISE;
    const gstIncludedPaise = Math.round((subtotalPaise * 18) / 118);
    const order: DemoOrder = {
      id: `ORD-DEMO-${Math.floor(100000 + Math.random() * 899999)}`,
      createdAt: new Date().toISOString(),
      status: "paid",
      paymentMethod: payload.paymentMethod,
      email: payload.email,
      fullName: payload.fullName,
      pinCode: payload.pinCode,
      city: payload.city,
      addressLine: payload.addressLine,
      subtotalPaise,
      gstIncludedPaise,
      shippingPaise,
      totalPaise: subtotalPaise + shippingPaise,
      subOrders: [...bySeller.values()],
      isDemo: true,
    };

    const nextProducts = state.products.map((product) => {
      const cartItem = state.cart.find((c) => c.productId === product.id);
      return cartItem
        ? { ...product, stock: Math.max(0, product.stock - cartItem.qty) }
        : product;
    });

    set({
      orders: [order, ...state.orders],
      cart: [],
      products: nextProducts,
      cartDrawerOpen: false,
    });
    return order;
  },

  advanceOrderStatus: (orderId) =>
    set((state) => {
      const flow: DemoOrder["status"][] = ["pending", "paid", "packed", "shipped", "delivered"];
      return {
        orders: state.orders.map((order) => {
          if (order.id !== orderId) return order;
          const idx = flow.indexOf(order.status);
          const nextStatus = flow[Math.min(flow.length - 1, idx + 1)];
          return { ...order, status: nextStatus };
        }),
      };
    }),

  signInDemo: (email, name) =>
    set({
      demoUser: { email, name, signedIn: true },
    }),

  signOutDemo: () =>
    set((state) => ({
      demoUser: { ...state.demoUser, signedIn: false },
    })),

  addAddress: (address) =>
    set((state) => ({
      savedAddresses: [
        ...state.savedAddresses,
        { ...address, id: `addr-${Date.now()}` },
      ],
    })),

  saveKitBookmark: (kitTitle) =>
    set((state) => ({
      savedKitIds: state.savedKitIds.includes(kitTitle)
        ? state.savedKitIds
        : [kitTitle, ...state.savedKitIds],
    })),

  updateSellerProduct: (productId, patch) =>
    set((state) => ({
      products: state.products.map((product) =>
        product.id === productId ? { ...product, ...patch } : product
      ),
    })),

  markProductVerified: (productId) =>
    set((state) => ({
      products: state.products.map((product) =>
        product.id === productId ? { ...product, needs_verification: false } : product
      ),
    })),
  };
});
