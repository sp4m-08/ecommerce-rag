import { FormEvent, KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from "react";
import {
  GlyphMoundVoiceInput,
  Icon,
  ScrawlButton,
  TapeLabel,
  toast,
  type GlyphMoundVariant,
} from "@ecommerce/ui";
import { KIT_TEMPLATES } from "../data/catalog";
import { formatInrFromPaise } from "../lib/compat";
import { routeToHref, type AppRoute } from "../lib/router";
import { useStore, type ChatMessage } from "../store/useStore";
import { CompatBadgeList } from "./CompatBadgeList";

const QUICK_PROMPTS = [
  "Soil moisture sensor for ESP32 under ₹500",
  "Weather station with OLED and 18650 cell",
  "Is BME280 compatible with Arduino Uno?",
  "Compare BME280 vs SHT31 vs DHT22",
];

function KitProposalNote({
  kit,
  navigate,
}: {
  kit: NonNullable<ChatMessage["kit"]>;
  navigate: (route: AppRoute) => void;
}) {
  const noteRef = useRef<HTMLDivElement>(null);
  const products = useStore((s) => s.products);
  const addKitToCart = useStore((s) => s.addKitToCart);
  const saveKitBookmark = useStore((s) => s.saveKitBookmark);

  useEffect(() => {
    if (!noteRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("../motion/gsapMotion").then((motion) => {
      if (cancelled || !noteRef.current) return;
      cleanup = motion.animateKitProposalIn(noteRef.current);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [kit.title]);

  const totalPaise = kit.items.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return sum + (product ? product.price_inr_paise * item.qty : 0);
  }, 0);
  const gstIncludedPaise = Math.round((totalPaise * 18) / 118);

  return (
    <div className="kit-note" ref={noteRef}>
      <div className="kit-note__head">
        <TapeLabel tone="yellow" className="m-text-5">KIT PROPOSAL</TapeLabel>
        <h4 className="m-text-6">{kit.title}</h4>
        <p className="m-text-5">{kit.summary}</p>
      </div>

      {kit.safetyNote ? (
        <p className="kit-note__safety m-text-5">
          <Icon name="shield" size={14} />
          <span>{kit.safetyNote}</span>
        </p>
      ) : null}

      <ul className="kit-note__rows">
        {kit.items.map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          return (
            <li key={item.productId} className="kit-note__row" data-kit-row="">
              <div className="kit-note__row-main">
                <a
                  href={routeToHref({ name: "product", slug: product.slug })}
                  className="m-text-6"
                  onClick={(event) => {
                    event.preventDefault();
                    navigate({ name: "product", slug: product.slug });
                  }}
                >
                  {item.qty}x {product.name}
                </a>
                <span className="tabular-nums m-text-5">{formatInrFromPaise(product.price_inr_paise * item.qty)}</span>
              </div>
              <p className="m-text-5 kit-note__reason">
                {item.optional ? <strong>[Optional] </strong> : null}
                {item.reason}
              </p>
            </li>
          );
        })}
      </ul>

      <CompatBadgeList issues={kit.compat.issues} />

      <div className="kit-note__foot">
        <div className="m-text-5">
          <strong className="tabular-nums m-text-6">{formatInrFromPaise(totalPaise)}</strong>
          <span> (incl. GST {formatInrFromPaise(gstIncludedPaise)})</span>
        </div>
        <div className="kit-note__btns">
          <ScrawlButton
            variant="primary"
            icon="bag"
            onClick={() => {
              addKitToCart(kit.items.map((i) => ({ productId: i.productId, qty: i.qty })));
              toast.success(`Added ${kit.items.length} kit parts to cart`);
            }}
          >
            Add all to cart
          </ScrawlButton>
          <button
            type="button"
            className="m-pill-toggle"
            onClick={() => {
              saveKitBookmark(kit.title);
              toast.success("Saved kit to Account");
            }}
          >
            Save kit
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ChatDock({ navigate }: { navigate: (route: AppRoute) => void }) {
  const open = useStore((s) => s.chatOpen);
  const setOpen = useStore((s) => s.setChatOpen);
  const contextId = useStore((s) => s.chatContextProductId);
  const products = useStore((s) => s.products);
  const messages = useStore((s) => s.messages);
  const streaming = useStore((s) => s.chatStreaming);
  const guidedMode = useStore((s) => s.guidedMode);
  const setGuidedMode = useStore((s) => s.setGuidedMode);
  const sendChatPrompt = useStore((s) => s.sendChatPrompt);
  const stopChatStream = useStore((s) => s.stopChatStream);
  const runGuidedKitBuilder = useStore((s) => s.runGuidedKitBuilder);
  const clearChat = useStore((s) => s.clearChat);

  const [input, setInput] = useState("");
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceVariant, setVoiceVariant] = useState<GlyphMoundVariant>("glyph");
  const [voicePromptIndex, setVoicePromptIndex] = useState(0);
  const [selectedKitId, setSelectedKitId] = useState(KIT_TEMPLATES[0].id);
  const [selectedBudget, setSelectedBudget] = useState(1500);
  const panelRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const contextProduct = contextId ? products.find((p) => p.id === contextId) : undefined;
  const activeVoicePhrase =
    contextProduct && voicePromptIndex === 0
      ? `Is ${contextProduct.name} compatible with Arduino Uno?`
      : QUICK_PROMPTS[voicePromptIndex % QUICK_PROMPTS.length];

  useEffect(() => {
    if (!open || !panelRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("../motion/gsapMotion").then((motion) => {
      if (cancelled || !panelRef.current) return;
      cleanup = motion.animateChatPanelEnter(panelRef.current);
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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages.length, streaming]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  if (!open) return null;

  const submitPrompt = () => {
    if (!input.trim() || streaming) return;
    sendChatPrompt(input);
    setInput("");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitPrompt();
  };

  const handleComposerKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitPrompt();
    }
  };

  return (
    <aside
      ref={panelRef}
      className="chat-dock"
      role="dialog"
      aria-label="Project kit assistant"
    >
      <div className="chat-dock__header">
        <div>
          <p className="m-text-5">COMPATIBILITY ASSISTANT</p>
          <h2 className="m-text-3">Build my kit</h2>
        </div>
        <div className="chat-dock__header-actions">
          <button
            type="button"
            className="chat-mode-btn m-text-5"
            aria-pressed={guidedMode}
            onClick={() => setGuidedMode(!guidedMode)}
          >
            {guidedMode ? "Guided Mode ON" : "Guided Mode"}
          </button>
          <button
            type="button"
            className="m-btn-3"
            aria-label="Close assistant"
            onClick={() => setOpen(false)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      </div>

      {contextProduct ? (
        <div className="chat-dock__context m-text-5">
          <Icon name="chip" size={15} />
          <span>Context: {contextProduct.name}</span>
          <button
            type="button"
            className="chat-dock__context-clear"
            onClick={() => setOpen(true, null)}
          >
            Clear
          </button>
        </div>
      ) : null}

      <div className="chat-dock__messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-msg chat-msg--${msg.role}`}>
            <div className="chat-msg__bubble">
              <p className="m-text">{msg.text}</p>
            </div>

            {msg.compatIssues ? <CompatBadgeList issues={msg.compatIssues} /> : null}

            {msg.productIds?.length ? (
              <div className="chat-msg__parts">
                {msg.productIds.map((pid) => {
                  const p = products.find((item) => item.id === pid);
                  if (!p) return null;
                  return (
                    <a
                      key={p.id}
                      href={routeToHref({ name: "product", slug: p.slug })}
                      className="chat-part-chip"
                      onClick={(event) => {
                        event.preventDefault();
                        navigate({ name: "product", slug: p.slug });
                      }}
                    >
                      <span className="m-text-6">{p.name}</span>
                      <span className="m-text-5 tabular-nums">
                        {formatInrFromPaise(p.price_inr_paise)} &middot; {p.logic_level}
                      </span>
                    </a>
                  );
                })}
              </div>
            ) : null}

            {msg.kit ? <KitProposalNote kit={msg.kit} navigate={navigate} /> : null}
          </div>
        ))}

        {streaming ? (
          <div className="chat-scribble" aria-label="Assistant is checking catalog and rules">
            <span />
            <span />
            <span />
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {guidedMode ? (
        <div className="chat-guided">
          <p className="m-text-5">GUIDED MODE (ZERO LLM CALLS)</p>
          <label className="m-text-5" htmlFor="guided-kit-select">
            Project template
            <select
              id="guided-kit-select"
              className="m-input"
              value={selectedKitId}
              onChange={(event) => setSelectedKitId(event.target.value)}
            >
              {KIT_TEMPLATES.map((kit) => (
                <option key={kit.id} value={kit.id}>
                  {kit.title}
                </option>
              ))}
            </select>
          </label>
          <label className="m-text-5" htmlFor="guided-budget-input">
            Target budget (INR)
            <input
              id="guided-budget-input"
              type="number"
              min={300}
              max={10000}
              step={100}
              className="m-input"
              value={selectedBudget}
              onChange={(event) => setSelectedBudget(Number(event.target.value) || 1500)}
            />
          </label>
          <ScrawlButton
            variant="cobalt"
            icon="check"
            onClick={() =>
              runGuidedKitBuilder({
                kitId: selectedKitId,
                boardId: "prod-esp32-devkit",
                budgetRupees: selectedBudget,
              })
            }
          >
            Generate checked BOM
          </ScrawlButton>
        </div>
      ) : (
        <div className="chat-dock__composer">
          {voiceOpen ? (
            <div className="chat-voice-panel">
              <div className="chat-voice-panel__bar m-text-5">
                <span>VOICE INPUT (DEMO)</span>
                <div className="chat-voice-panel__controls">
                  <button
                    type="button"
                    className={`chat-voice-pill ${voiceVariant === "glyph" ? "is-active" : ""}`}
                    aria-pressed={voiceVariant === "glyph"}
                    onClick={() => setVoiceVariant("glyph")}
                  >
                    Glyphs
                  </button>
                  <button
                    type="button"
                    className={`chat-voice-pill ${voiceVariant === "dots" ? "is-active" : ""}`}
                    aria-pressed={voiceVariant === "dots"}
                    onClick={() => setVoiceVariant("dots")}
                  >
                    Dots
                  </button>
                  <button
                    type="button"
                    className="chat-voice-pill"
                    onClick={() => setVoicePromptIndex((idx) => idx + 1)}
                  >
                    Next sample
                  </button>
                </div>
              </div>
              <GlyphMoundVoiceInput
                variant={voiceVariant}
                phrase={activeVoicePhrase}
                placeholder="Tap the yellow mic to speak (Demo)"
                listeningLabel="Listening..."
                autoPlay={false}
                onTranscript={(transcript) => {
                  setInput("");
                  sendChatPrompt(transcript);
                  setVoicePromptIndex((idx) => idx + 1);
                  toast.info("Voice query sent to kit assistant");
                }}
              />
            </div>
          ) : (
            <div className="chat-quick-row">
              {QUICK_PROMPTS.map((q) => (
                <button key={q} type="button" className="chat-quick-chip m-text-5" onClick={() => sendChatPrompt(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={handleSubmit} className="chat-form chat-composer-box">
            <label htmlFor="chat-dock-input" className="visually-hidden">
              Describe your project or compatibility question
            </label>
            <ScrawlButton
              type="button"
              variant="circle"
              icon="mic"
              className={`chat-mic-toggle ${voiceOpen ? "is-active" : ""}`}
              aria-label={voiceOpen ? "Hide voice dictation" : "Voice input (Demo)"}
              aria-pressed={voiceOpen}
              onClick={() => setVoiceOpen((prev) => !prev)}
            />
            <textarea
              ref={textareaRef}
              id="chat-dock-input"
              rows={1}
              className="m-input chat-textarea"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder="e.g. Weather station with OLED + 18650"
              maxLength={320}
            />
            {streaming ? (
              <ScrawlButton
                type="button"
                variant="secondary"
                icon="stop"
                aria-label="Stop assistant response"
                onClick={stopChatStream}
              >
                Stop
              </ScrawlButton>
            ) : (
              <ScrawlButton
                type="submit"
                variant="yellow"
                icon="send"
                aria-label="Send project message"
                disabled={!input.trim()}
              >
                Ask
              </ScrawlButton>
            )}
          </form>
          <div className="chat-dock__meta-row">
            <span className="m-text-5 chat-composer-hint">Enter sends · Shift+Enter for new line</span>
            <button type="button" className="m-text-5 chat-clear-btn" onClick={clearChat}>
              Clear thread
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
