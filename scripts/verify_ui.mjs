import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(new URL("../apps/web/package.json", import.meta.url));
const { chromium, firefox } = require("playwright");

const EVIDENCE_DIR = path.resolve("docs/ui-evidence");
const DIST_DIR = path.resolve("apps/web/dist");
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath.startsWith("/api/")) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "api_not_running_in_static_preview" }));
      return;
    }
    let filePath = path.join(DIST_DIR, reqPath === "/" ? "index.html" : reqPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, "index.html");
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(PORT, "127.0.0.1", () => resolve(server));
  });
}

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      diff: doc.scrollWidth - doc.clientWidth,
    };
  });
  if (overflow.diff > 1) {
    throw new Error(`Horizontal overflow on ${label}: scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth}`);
  }
}

async function main() {
  const server = await startStaticServer();
  const report = { checks: [], errors: [], screenshots: [] };

  try {
    // 1. Chromium matrix across 1440, 768, 375 (normal motion + interactive click-through)
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();

      page.on("console", (msg) => {
        if (msg.type() === "error") report.errors.push(`console.error: ${msg.text()}`);
      });
      page.on("pageerror", (err) => {
        report.errors.push(`pageerror: ${err.message}`);
      });

      // Home 1440
      await page.goto(BASE_URL, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts?.ready);
      const brandCheck = await page.evaluate(() => ({
        title: document.title,
        iconHref: document.querySelector('link[rel="icon"]')?.getAttribute("href"),
      }));
      if (!brandCheck.title.includes("Solderly") || brandCheck.iconHref !== "/favicon.png") {
        throw new Error(`Brand/favicon check failed: ${JSON.stringify(brandCheck)}`);
      }
      report.checks.push(`Brand title & favicon -> title="${brandCheck.title}", icon=${brandCheck.iconHref}`);
      await assertNoOverflow(page, "home-1440");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "home-1440.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/home-1440.png");

      // Click Featured Board Callout #2
      await page.locator("#featured .hv-item__btn").nth(1).click();
      const calloutPressed = await page.locator("#featured .hv-item__btn").nth(1).getAttribute("aria-pressed");
      report.checks.push(`Featured callout 2 toggle -> aria-pressed=${calloutPressed}`);

      // Toggle FAQ item
      await page.locator("#faq details summary").first().click();
      const faqOpen = await page.locator("#faq details").first().evaluate((el) => el.hasAttribute("open"));
      report.checks.push(`FAQ first details toggle -> open=${faqOpen}`);

      // Verify bottom-right sticky chatbot launcher opens ChatDock
      await page.locator(".chat-fab").click();
      await page.waitForSelector(".chat-dock");
      await page.keyboard.press("Escape");
      report.checks.push("Bottom-right sticky .chat-fab launcher opens ChatDock -> passed");

      // Navigate to Catalog and exercise filters + loading/error state toggles
      await page.locator('#nav .nav-links a:has-text("Catalog")').click();
      await page.waitForSelector("#catalog-title");
      await page.waitForFunction(() =>
        [...document.images].every((img) => img.complete && img.naturalWidth > 0)
      );
      await page.waitForTimeout(450);
      await assertNoOverflow(page, "catalog-1440");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "catalog-1440.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/catalog-1440.png");

      await page.locator('button:has-text("Sensors")').click();
      await page.locator('button:has-text("Loading state")').click();
      await page.waitForSelector(".m-skeleton-card");
      await page.locator('button:has-text("Loading state")').click();
      await page.locator('button:has-text("Reset filters")').click();
      report.checks.push("Catalog filter + ruled-skeleton loading state + reset -> passed");

      // Open PDP and test gallery + board compat selector + ask assistant
      await page.locator(".product-card__title a").first().click();
      await page.waitForSelector("#pdp-title");
      await page.locator('button[role="tab"]:has-text("Pinout & bus")').click();
      await page.keyboard.press("ArrowRight");
      await page.waitForSelector('button[role="tab"]:has-text("Dimensions")[aria-selected="true"]');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(350);
      await assertNoOverflow(page, "pdp-1440");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "pdp-1440.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/pdp-1440.png");

      // Open BME280 and check Arduino Uno compatibility warning
      await page.goto(`${BASE_URL}/product/bosch-bme280-env-breakout`, { waitUntil: "networkidle" });
      await page.selectOption("#pdp-board-select", "prod-arduino-uno-r3");
      await page.waitForSelector(".compat-row");
      report.checks.push("PDP compatibility check (BME280 + Uno) -> rendered deterministic issue");

      // Open Chat via "Ask assistant about this part", test voice mound dictation, submit kit prompt, add all to cart
      await page.locator('button:has-text("Ask assistant about this part")').click();
      await page.waitForSelector(".chat-dock");
      await page.locator(".chat-mic-toggle").click();
      await page.waitForSelector(".scrawl-voice");
      await page.locator(".scrawl-voice__btn").click();
      await page.waitForTimeout(1050);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "chat-voice-1440.png") });
      report.screenshots.push("docs/ui-evidence/chat-voice-1440.png");
      await page.locator(".chat-mic-toggle").click();
      await page.locator(".chat-quick-chip").nth(1).click();
      await page.waitForSelector(".kit-note");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "chat-kit-1440.png") });
      report.screenshots.push("docs/ui-evidence/chat-kit-1440.png");

      await page.locator('.kit-note button:has-text("Add all to cart")').click();
      await page.waitForSelector(".cart-drawer");
      await page.locator('.cart-drawer button[aria-label^="Increase quantity"]').first().click();
      await page.waitForSelector('.cart-drawer [data-chip]');
      await page.waitForTimeout(480);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "cart-drawer-1440.png") });
      report.screenshots.push("docs/ui-evidence/cart-drawer-1440.png");

      // Proceed to Checkout -> test invalid PIN error -> fill valid -> place demo order -> verify Orders
      await page.locator('.cart-drawer button:has-text("Proceed to checkout")').click();
      await page.waitForSelector("#checkout-title");
      await page.locator('button:has-text("Complete demo order")').click();
      await page.waitForSelector(".field-error");
      await page.locator('button:has-text("Use saved demo address")').click();
      await page.locator('button:has-text("Complete demo order")').click();
      await page.waitForSelector("#orders-title");
      await assertNoOverflow(page, "orders-1440");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "orders-1440.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/orders-1440.png");
      report.checks.push("Chat kit -> Cart drawer -> Checkout PIN validation -> Order confirmation -> passed");

      // Visit Compare, Account, Seller, Admin, Credits, Legal
      for (const route of ["/compare", "/account", "/seller", "/admin", "/credits", "/legal"]) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
        await assertNoOverflow(page, `${route}-1440`);
      }
      await page.goto(`${BASE_URL}/compare`, { waitUntil: "networkidle" });
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "compare-1440.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/compare-1440.png");
      report.checks.push("Visited /compare, /account, /seller, /admin, /credits, /legal at 1440px -> zero overflow");

      // Tablet 768px
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.goto(BASE_URL, { waitUntil: "networkidle" });
      await assertNoOverflow(page, "home-768");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "home-768.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/home-768.png");

      await page.goto(`${BASE_URL}/catalog`, { waitUntil: "networkidle" });
      await assertNoOverflow(page, "catalog-768");

      // Mobile 375px + Mobile Cobalt Menu Sheet open/Escape close
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(BASE_URL, { waitUntil: "networkidle" });
      await assertNoOverflow(page, "home-375");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "home-375.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/home-375.png");

      await page.locator("button.nav-menu").click();
      await page.waitForSelector("#nav-sheet[data-open]");
      await page.waitForTimeout(550);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "mobile-menu-375.png") });
      report.screenshots.push("docs/ui-evidence/mobile-menu-375.png");
      await page.keyboard.press("Escape");
      const menuClosed = await page.locator("#nav-sheet").evaluate((el) => !el.hasAttribute("data-open"));
      report.checks.push(`Mobile cobalt menu open + Escape close -> closed=${menuClosed}`);

      await page.goto(`${BASE_URL}/catalog`, { waitUntil: "networkidle" });
      await page.waitForFunction(() =>
        [...document.images].every((img) => img.complete && img.naturalWidth > 0)
      );
      await assertNoOverflow(page, "catalog-375");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "catalog-375.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/catalog-375.png");

      await page.locator(".catalog-filter-toggle").click();
      await page.waitForSelector(".catalog-extra-filters.is-open");
      await page.locator(".catalog-filter-toggle").click();

      await page.goto(`${BASE_URL}/product/esp32-wroom-32-devkit`, { waitUntil: "networkidle" });
      await assertNoOverflow(page, "pdp-375");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "pdp-375.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/pdp-375.png");

      await page.locator(".mobile-sticky-bar button:has-text('Ask AI')").click();
      await page.waitForSelector(".chat-dock");
      await page.locator(".chat-mic-toggle").click();
      await page.waitForSelector(".scrawl-voice");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "chat-voice-375.png") });
      report.screenshots.push("docs/ui-evidence/chat-voice-375.png");
      await page.keyboard.press("Escape");

      await page.goto(`${BASE_URL}/compare`, { waitUntil: "networkidle" });
      await assertNoOverflow(page, "compare-375");
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "compare-375.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/compare-375.png");

      for (const route of ["/cart", "/checkout", "/orders", "/account", "/seller", "/admin"]) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
        await assertNoOverflow(page, `${route}-375`);
      }
      report.checks.push("Mobile 375px full route sweep (/catalog filter drawer, /product sticky bar, ChatDock, /compare cards, /cart..admin) -> passed");

      // Reduced motion ON (Chromium)
      const reducedCtx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      const reducedPage = await reducedCtx.newPage();
      reducedPage.on("console", (msg) => {
        if (msg.type() === "error") report.errors.push(`reduced.console.error: ${msg.text()}`);
      });
      await reducedPage.goto(BASE_URL, { waitUntil: "networkidle" });
      const hasDataLive = await reducedPage.evaluate(() => document.documentElement.hasAttribute("data-live"));
      await reducedPage.screenshot({ path: path.join(EVIDENCE_DIR, "home-1440-reduced-motion.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/home-1440-reduced-motion.png");
      report.checks.push(`Reduced motion gate -> data-live=${hasDataLive}`);
      await reducedCtx.close();
    } finally {
      await browser.close();
    }

    // 2. Firefox run (must show the finished static layout cleanly with no console errors)
    const ff = await firefox.launch();
    try {
      const ffCtx = await ff.newContext({ viewport: { width: 1440, height: 900 } });
      const ffPage = await ffCtx.newPage();
      ffPage.on("console", (msg) => {
        if (msg.type() === "error") report.errors.push(`firefox.console.error: ${msg.text()}`);
      });
      await ffPage.goto(BASE_URL, { waitUntil: "networkidle" });
      await ffPage.evaluate(() => document.fonts?.ready);
      await assertNoOverflow(ffPage, "firefox-home-1440");
      await ffPage.screenshot({ path: path.join(EVIDENCE_DIR, "home-1440-firefox.png"), fullPage: true });
      report.screenshots.push("docs/ui-evidence/home-1440-firefox.png");
      report.checks.push("Firefox 1440 static layout -> rendered cleanly, zero overflow");
      await ffCtx.close();
    } finally {
      await ff.close();
    }
  } finally {
    server.close();
  }

  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
