# Project decisions

## DEC-0001 — Foundation defaults

- **OpenAPI:** `flask-openapi3` is the selected integration target; Pydantic v2 models remain the source of truth.
- **Flask SSE:** chat runs as a separate Flask process behind Gunicorn `gthread`; Quart is only considered if load testing proves the target concurrency cannot be met.
- **Neon region:** not hardcoded yet. Choose the nearest currently available region to India, then record measured query latency before production deployment.
- **Hosting:** not hardcoded yet. The deployment target must support independently scalable API, chat, and worker processes.
- **Phase 1 note:** credentials and external service values remain environment placeholders until supplied by the owner.
- **UI reference:** 21st search result `Product Card` (id 46375, https://21st.dev/@aadixc0de/components/product-card) informed the product-card interaction shape only. Its theme, shadows, dark mode, dependencies, and demo data were not copied because they conflict with the project design rules.
- **UI foundation:** the first screen uses the existing Scrawl direction and keeps the chat entry action prominent; no brand name or fabricated product data is used.

## DEC-0002 — Storefront UI, Motion Split & Cited Demo Catalog

- **Shared UI package (`packages/ui`):** Scrawl design tokens (`--color-1..8`), self-hosted OFL fonts (`Playpen Sans`, `Host Grotesk`, `Playwrite US Modern`), plain 2px stroke `Icon` module, `ScrawlButton`, `ScrawlLink`, `TapeLabel`, `StickerFrame`, `StatusBadge`, `RuledSkeleton`, and Scrawl-styled Sonner `ScrawlToaster`.
- **Two-engine motion split (Addendum B5):** Engine 1 CSS scroll-driven scenes (`@layer scenes` scoped to `[data-live]`) run only on Home (`#process`, `#featured`, `#restocks`, `#contact`); Engine 2 GSAP (`gsap` + `ScrollTrigger` + `@gsap/react`) sits in a lazy-loaded `motion` chunk (`51.61 KB` gzipped in Vite build, within the `60 KB` budget) while main entry stays at `100.11 KB` gzipped (`<= 170 KB`). All GSAP animations honor `prefers-reduced-motion: reduce` via `gsap.matchMedia()`.
- **Routing:** Client-side History + hash-fallback router in `apps/web/src/lib/router.tsx` covers `/`, `/catalog`, `/search`, `/product/:slug`, `/compare`, `/cart`, `/checkout`, `/orders`, `/orders/:id`, `/account`, `/seller`, `/admin`, `/credits`, and `/legal`.
- **Compatibility integration:** `apps/web/src/lib/compat.ts` calls `POST /api/v1/compatibility/check` when the Flask API is available and falls back deterministically to the matching client rule set when running frontend-only.
- **Data honesty:** Electrical specs for the 14 showcased parts are cited from manufacturer datasheets (`spec_sources[]`), product graphics are agent-generated Scrawl-style SVG illustrations (`CC0 / Project Asset`), and all prices, stock counts, seller names, draft policies, and `.example` contacts are clearly labeled `DEMO` / `DRAFT` in `docs/placeholders.md`.

## DEC-0003 — 21st MCP Animated Component Integration

- **Fetched 21st component (`id: 44850`):** `Delta Number Ticker` by `dhxwhy` (`https://21st.dev/community/components/dhxwhy/delta-number-ticker/default`), retrieved via `21st:get_component` (pure React + Web Animations API, zero external animation library). Adapted into `packages/ui/src/DeltaNumberTicker.tsx` and exported alongside `InrTicker`: replaced Tailwind utility classes and `lucide-react` icons with local `Icon` (`arrow-up-right` / `arrow-down-right`), removed `linear-gradient` mask and `box-shadow` flight lift per `DESIGN.md`, mapped delta chip tones to `--color-3` (cobalt good/savings), `--color-5` (orange cost increase), and `--color-4` (yellow neutral), preserved 20 ms staggered rolling digit columns, `"was ..."` ghost trail, and `aria-live="polite"` announcements. Wired into `CartDrawer`, `CartPage`, and `CheckoutPage`.
- **21st search pattern adaptations (zero new runtime dependencies):**
  - **Sliding pill tabs (inspired by `id: 24930`, `educalvolpz` SmoothUI Animated Tabs):** Implemented `packages/ui/src/AnimatedTabs.tsx` using `ResizeObserver` + hardware-composited `translateX` sliding yellow indicator (`--color-4` with ink border, `>= 48px` tap targets, reduced-motion safe, full `ArrowLeft`/`ArrowRight`/`Home`/`End` WAI-ARIA tablist navigation). Wired into `ProductPage` gallery views and `AccountPage` auth toggle.
  - **Prompt composer & streaming Stop morph (inspired by `id: 31882` Prompt Input & `id: 43111` AI Prompt Box):** Upgraded `ChatDock.tsx` + `useStore.ts` (`stopChatStream`) with an auto-growing `<textarea>` (`Enter` sends, `Shift+Enter` inserts newline), chip hover lift, and a live `Send` to `Stop` button swap while `chatStreaming` is active.
- **21st Logo Search status:** `21st:search_logo` was queried for `"arduino"` and `"raspberry pi"` and returned `Logo search is temporarily unavailable` on both attempts; no unverified brand marks were fabricated.

## DEC-0004 — Glyph Mound Voice Input (`ChatDock`)

- **Monorepo placement:** Placed `GlyphMoundVoiceInput` in `packages/ui/src/GlyphMoundVoiceInput.tsx` (exported by `@ecommerce/ui` alongside `Icon`, `ScrawlButton`, `AnimatedTabs`, and `DeltaNumberTicker`) instead of creating `/components/ui`, installing `shadcn` CLI, Tailwind CSS, or `lucide-react` (all of which conflict with the existing Vite + React monorepo and `AGENTS.md` dependency/icon-library rules).
- **Scrawl design adaptation (`DESIGN.md`):** Stripped the hardcoded dark `#0b0b0b`/`#f4f4f4` palette, drop shadows, canvas `createLinearGradient` streaks, filter glow blur, and Tailwind utility classes. Restyled via `.scrawl-voice*` classes in `packages/ui/scrawl.css` using `--color-1..8` and `--font-2`, derived canvas RGB from computed `var(--color-2)`, replaced inline `<svg>` with local `Icon` (`mic`/`stop`), enlarged the mic trigger to `48x48px` (`--color-4` idle, `--color-5` listening, `--color-3` thinking), and replaced the sample `"Client 1/Client 2"` phrase with labeled `DEMO` electronics prompts (`QUICK_PROMPTS` + PDP context-aware query).
- **Chatbot integration:** Wired into `apps/web/src/components/ChatDock.tsx` behind a composer mic toggle (`aria-pressed`) with `Glyphs`/`Dots` mode switcher, sample switcher, and automatic prompt submission on `onTranscript`.

## DEC-0005 — Automated Open-License Product Photo Pipeline

- **Pipeline (`scripts/catalog/fetch_images.py`):** Four-tier source lookup matching `00-base-brief.md` Section 9.2 priority: (1) owner-supplied local overrides (`data/catalog/owner-images/`), (2) Wikimedia Commons File namespace (`CC0`, `CC BY`, `CC BY-SA`), (3) Openverse API (`cc0`, `by`, `by-sa`, `pdm` downloaded via Openverse thumbnail/media endpoints), and (4) explicit open-hardware PCB repositories (`adafruit/Adafruit-SHT31-Sensor-Breakout-PCB`, `CC BY-SA 3.0`). Rejects `NC`/`ND`, screenshots, and retailer scraping; stores local files in `apps/web/public/images/parts/` and emits `ProductImage` metadata (`15/15` parts covered cleanly) to `apps/web/src/data/productImages.generated.json`.
- **Frontend integration:** `apps/web/src/data/catalog.ts` merges `productImages.generated.json` into `PRODUCTS`. `PartIllustration.tsx` renders downloaded photos with `object-fit: contain` on `--color-6` for the front product/card/cart/compare view and keeps Scrawl SVG diagrams for PDP `Pinout & bus` and `Dimensions` tabs plus error fallbacks. Attribution links appear on `ProductPage` and `/credits`.
- **21st Grid Pulse note:** `21st:search("grid pulse background")` located `[id: 27200] Grid Pulse` (`carolinaraulino`, no npm deps), `[id: 8279] PulsarGridBackground`, and `[id: 18236] Grid Bloom` (`three` / `@react-three/fiber`). Free `get_component` quota (`2/2` per day) is exhausted, and per `DESIGN.md` a rainbow gradient / neon WebGL glow cannot be used raw; only a hairline `--color-7` / `--color-4` Scrawl adaptation would fit.

## DEC-0006 — Owner-Approved Brand Name & Browser Icon

- **Brand name:** Owner selected **`Solderly`** (replacing the temporary working label `PARTS / PROJECTS`) across header/footer wordmarks, route `document.title` updates in `apps/web/src/lib/router.tsx`, `apps/web/index.html`, and first-party demo seller name (`Solderly Hub (Demo First-Party)`).
- **Favicon / brand icon:** Owner supplied the soldering iron icon (`apps/web/public/favicon.png`, Allowed Source #1 in `00-base-brief.md` Section 9.2), wired as `<link rel="icon" type="image/png" href="/favicon.png" />`, `<link rel="apple-touch-icon" href="/favicon.png" />`, and alongside the `Solderly` wordmark in `LayoutChrome.tsx`.
