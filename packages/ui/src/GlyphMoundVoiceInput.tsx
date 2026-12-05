import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";

export type GlyphMoundVariant = "glyph" | "dots";

export interface GlyphMoundVoiceInputProps {
  /** "glyph": the mound is drawn in shimmering characters. "dots": dot matrix following signal level. */
  variant?: GlyphMoundVariant;
  /** Words the voice field receives; fly from the mound and settle in order. */
  phrase?: string;
  /** Shown while the field is idle. */
  placeholder?: string;
  /** Shown from tap until the first word lands. */
  listeningLabel?: string;
  /** Loop the take (tap, dictate, think, clear) automatically. */
  autoPlay?: boolean;
  /** Height of the stage container. */
  height?: string | number;
  className?: string;
  /** Called once a take finishes transcribing with the full phrase. */
  onTranscript?: (text: string) => void;
}

type Phase = "idle" | "listening" | "thinking" | "done" | "clearing";

export const T = {
  firstWord: 0.75,
  perWord: 0.22,
  flight: 0.48,
  resolve: 0.36,
  thinkAfter: 0.25,
  think: 0.9,
  hold: 2.6,
  clearStagger: 0.02,
  clearDur: 0.35,
  emptyGap: 0.4,
  restBeforeTap: 0.9,
};

export interface Timeline {
  preClear: boolean;
  tap: number;
  spawns: number[];
  fall: number;
  think: number;
  done: number;
  clear: number;
  placeholder: number;
  next: number;
}

export function clearSpan(words: number) {
  return Math.max(0, words - 1) * T.clearStagger + T.clearDur;
}

export function makeTimeline(
  words: number,
  tap: number,
  preClear: boolean,
  loop: boolean
): Timeline {
  const spawns = Array.from({ length: words }, (_, i) => tap + T.firstWord + i * T.perWord);
  const last = spawns[spawns.length - 1] ?? tap + T.firstWord;
  const think = last + T.thinkAfter;
  const done = think + T.think;
  const clear = loop ? done + T.hold : Infinity;
  const placeholder = clear + clearSpan(words) + T.emptyGap;
  return {
    preClear,
    tap,
    spawns,
    fall: think - 0.55,
    think,
    done,
    clear,
    placeholder,
    next: placeholder + T.restBeforeTap,
  };
}

export function phaseAt(tl: Timeline, t: number): Phase {
  if (t < tl.tap) return tl.preClear ? "clearing" : "idle";
  if (t < tl.think) return "listening";
  if (t < tl.done) return "thinking";
  if (t < tl.clear) return "done";
  if (t < tl.placeholder) return "clearing";
  return "idle";
}

export function stopEarly(tl: Timeline, t: number, loop: boolean): Timeline {
  if (t < tl.tap || t >= tl.think) return tl;
  const spawns = tl.spawns.map((s, i) => {
    if (s <= t) return s;
    const k = tl.spawns.slice(0, i).filter((x) => x > t).length;
    return t + 0.05 + k * 0.06;
  });
  const last = spawns[spawns.length - 1] ?? t;
  const think = Math.max(t + 0.05, last + 0.14);
  const done = think + T.think;
  const clear = loop ? done + T.hold : Infinity;
  const placeholder = clear + clearSpan(spawns.length) + T.emptyGap;
  return {
    ...tl,
    spawns,
    fall: Math.min(tl.fall, t),
    think,
    done,
    clear,
    placeholder,
    next: placeholder + T.restBeforeTap,
  };
}

const hn = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

const TIER_FAINT = ".,:;~-=+'";
const TIER_LOW = "()/|1?ijltfrxvnuczj";
const TIER_MID = "JUYXCLQ0Zmwqpdbkhao";
const TIER_HIGH = "*#%&8$BMW@";

function pickChar(v: number) {
  const tier =
    v < 0.12 ? TIER_FAINT : v < 0.38 ? TIER_LOW : v < 0.62 ? TIER_MID : TIER_HIGH;
  return tier[(Math.random() * tier.length) | 0] ?? "*";
}

interface Particle {
  word: number;
  born: number;
  dur: number;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  size: number;
}

export function GlyphMoundVoiceInput({
  variant = "glyph",
  phrase = "Soil moisture sensor for ESP32 under ₹500",
  placeholder = "Tap the mic to speak (Demo dictation)",
  listeningLabel = "Listening...",
  autoPlay = true,
  height = "auto",
  className = "",
  onTranscript,
}: GlyphMoundVoiceInputProps) {
  const words = useMemo(
    () => phrase.trim().split(/\s+/).filter(Boolean),
    [phrase]
  );

  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const idlePhRef = useRef<HTMLSpanElement>(null);
  const listenPhRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);

  const eng = useRef({
    clock: 0,
    tl: null as Timeline | null,
    t0: 0,
    spawned: 0,
    particles: [] as Particle[],
    chars: [] as string[],
    inkRgb: "18, 18, 18",
    fontFamily: "sans-serif",
    phase: "idle" as Phase,
    seconds: -1,
    reported: false,
    reduced: false,
  });

  const propsRef = useRef({ autoPlay, onTranscript, words, variant });
  propsRef.current = { autoPlay, onTranscript, words, variant };

  const begin = useCallback((preClear: boolean, tap: number) => {
    const e = eng.current;
    e.t0 = e.clock;
    e.tl = makeTimeline(
      propsRef.current.words.length,
      tap,
      preClear,
      propsRef.current.autoPlay
    );
    e.spawned = 0;
    e.particles = [];
    e.reported = false;
  }, []);

  useEffect(() => {
    if (autoPlay) begin(false, 0.55);
    else {
      eng.current.tl = null;
      setPhase("idle");
      setSeconds(0);
    }
  }, [autoPlay, words, begin]);

  const onPress = () => {
    const e = eng.current;
    const t = e.clock - e.t0;
    const p = e.tl ? phaseAt(e.tl, t) : "idle";
    if (p === "listening" && e.tl) {
      e.tl = stopEarly(e.tl, t, propsRef.current.autoPlay);
      return;
    }
    if (p === "thinking") return;
    const hasText = p === "done" || p === "clearing";
    begin(hasText, hasText ? clearSpan(propsRef.current.words.length) + 0.2 : 0.08);
  };

  useEffect(() => {
    const card = cardRef.current;
    const canvas = canvasRef.current;
    if (!card || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const e = eng.current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    e.reduced = mq.matches;
    const onMq = () => {
      e.reduced = mq.matches;
    };
    mq.addEventListener?.("change", onMq);

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const r = card.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(card);

    // Derive RGB & font family directly from Scrawl CSS custom properties.
    const readTheme = () => {
      const cs = getComputedStyle(card);
      const nums = cs.color.match(/\d+/g);
      if (nums && nums.length >= 3) {
        e.inkRgb = `${nums[0]}, ${nums[1]}, ${nums[2]}`;
      }
      if (cs.fontFamily) e.fontFamily = cs.fontFamily;
    };
    readTheme();

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
    });
    io.observe(card);

    let raf = 0;
    let last = performance.now();
    let frame = 0;

    const moundCentre = (t: number) =>
      w * (0.48 + 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3 + 1));

    const shape = (x: number, t: number, still: boolean) => {
      const c = still ? w * 0.48 : moundCentre(t);
      const dx = Math.abs(x - c) / (w * 0.33);
      const tri = dx < 1 ? (1 - dx) ** 1.15 : 0;
      const gau = Math.exp(-(((x - c) / (w * 0.15)) ** 2));
      const so = still ? w * 0.08 : w * 0.1 * Math.sin(t * 1.3 + 1);
      const sec = 0.3 * Math.exp(-(((x - c - so) / (w * 0.06)) ** 2));
      const so2 = still ? -w * 0.12 : -w * 0.14 * Math.sin(t * 0.7 + 2);
      const third = still
        ? 0
        : 0.22 *
          Math.max(0, Math.sin(t * 1.9)) *
          Math.exp(-(((x - c - so2) / (w * 0.05)) ** 2));
      const loud = still
        ? 1
        : 0.7 +
          0.22 * (0.5 + 0.5 * Math.sin(t * 8.3)) * (0.5 + 0.5 * Math.sin(t * 2.9 + 1)) +
          0.08 * Math.sin(t * 11.3 + x * 0.035);
      return ((0.6 * tri + 0.4 * gau + sec + third) / 1.05) * loud;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      e.clock += dt;
      frame += 1;
      if (frame % 30 === 1) readTheme();

      const { autoPlay: loop, words: ws, variant: v, onTranscript: report } =
        propsRef.current;
      let tl = e.tl;
      let t = e.clock - e.t0;
      if (tl && loop && t >= tl.next) {
        begin(false, 0);
        tl = e.tl;
        t = 0;
      }

      const ph: Phase = tl ? phaseAt(tl, t) : "idle";
      if (ph !== e.phase) {
        e.phase = ph;
        setPhase(ph);
        if (ph === "done" && !e.reported) {
          e.reported = true;
          report?.(ws.join(" "));
        }
      }
      const secs =
        tl && ph === "listening" ? Math.floor(Math.max(0, t - tl.tap)) : 0;
      if (secs !== e.seconds) {
        e.seconds = secs;
        setSeconds(secs);
      }

      const reduced = e.reduced;

      const idleOp = !tl
        ? 1
        : t < tl.tap
          ? tl.preClear
            ? 0
            : 1 - smooth((t - (tl.tap - 0.12)) / 0.12)
          : smooth((t - tl.placeholder) / 0.4);
      const firstSpawn = tl ? (tl.spawns[0] ?? tl.think) : 0;
      const listenOp =
        tl && t >= tl.tap && t < tl.think + 0.3
          ? smooth((t - tl.tap - 0.12) / 0.15) *
            (1 - smooth((t - firstSpawn - 0.05) / 0.3))
          : 0;
      if (idlePhRef.current) idlePhRef.current.style.opacity = String(idleOp);
      if (listenPhRef.current) listenPhRef.current.style.opacity = String(listenOp);

      for (let i = 0; i < ws.length; i += 1) {
        const el = wordRefs.current[i];
        if (!el) continue;
        let op = 0;
        let lift = 0;
        if (tl) {
          if (t < tl.tap) {
            if (tl.preClear) {
              const c = clamp01((t - i * T.clearStagger) / T.clearDur);
              op = 1 - c;
            }
          } else if (t >= tl.clear) {
            const c = clamp01((t - tl.clear - i * T.clearStagger) / T.clearDur);
            op = 1 - smooth(c);
            lift = -3 * smooth(c);
          } else {
            const land = (tl.spawns[i] ?? tl.tap) + (reduced ? 0 : T.flight);
            const p = clamp01((t - land + 0.1) / T.resolve);
            op = reduced ? smooth(p * 2) : p <= 0 ? 0 : 0.35 + 0.65 * smooth(p);
            lift = reduced ? 0 : 4 * (1 - smooth(p));
          }
        }
        el.style.opacity = op.toFixed(3);
        el.style.transform =
          Math.abs(lift) > 0.05 ? `translateY(${lift.toFixed(2)}px)` : "";
      }

      if (buttonRef.current && tl && !reduced) {
        const k = Math.exp(-(((t - tl.tap) / 0.07) ** 2));
        buttonRef.current.style.transform =
          k > 0.01 ? `scale(${(1 - 0.07 * k).toFixed(3)})` : "";
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!tl || w === 0) return;

      let env = 0;
      if (t >= tl.tap && t < tl.done) {
        env =
          smooth((t - tl.tap - 0.05) / 0.7) *
          (1 - 0.72 * smooth((t - tl.fall) / 0.9));
      } else if (t >= tl.done) {
        env = 0.28 * (1 - smooth((t - tl.done) / 0.5));
      }

      const col = e.inkRgb;
      const still = reduced;
      const base = h - 6;

      if (env > 0.005) {
        if (v === "glyph") {
          const cw = 5.2;
          const rh = 7.6;
          const cols = Math.floor((w - 16) / cw);
          const x0 = (w - cols * cw) / 2;
          const rows = 9;
          if (e.chars.length !== cols * rows) {
            e.chars = new Array(cols * rows).fill("");
          }
          ctx.font = `600 8px ${e.fontFamily}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const c = still ? w * 0.48 : moundCentre(t);
          for (let ci = 0; ci < cols; ci += 1) {
            const x = x0 + (ci + 0.5) * cw;
            const hp = env * 46 * shape(x, t, still);
            const floor = env * Math.exp(-(((x - c) / (w * 0.33)) ** 8));
            for (let r = 0; r < rows; r += 1) {
              const yc = r * rh + rh / 2;
              const d = hp - yc;
              let lv =
                d > 0 ? clamp01(d / (26 * Math.max(0.45, env)) + 0.28) : -1;
              if (r === 0 && floor > 0.2) lv = Math.max(lv, 0.2 + 0.3 * floor);
              let alpha: number;
              if (lv < 0) {
                if (d < -12 || still || Math.abs(x - c) > w * 0.34) continue;
                const idx = ci * rows + r;
                const seed =
                  Math.sin(idx * 12.9898 + Math.floor(t * 9) * 78.233) *
                  43758.5453;
                if (seed - Math.floor(seed) > 0.12 * env) continue;
                lv = 0.08;
                alpha = 0.36 * env;
              } else {
                const n = still ? 0.72 : hn(ci, r, Math.floor(t * 12));
                if (r > 0 && n < 0.1 * (1 - lv)) continue;
                lv = clamp01(lv * (0.75 + 0.4 * n));
                alpha = (0.28 + 0.72 * lv) * Math.min(1, env * 3);
              }
              const idx = ci * rows + r;
              if (!e.chars[idx] || (!still && Math.random() < 0.32)) {
                e.chars[idx] = pickChar(lv);
              }
              ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
              ctx.fillText(e.chars[idx] ?? "*", x, base - yc + 2);
            }
          }
        } else {
          const pitch = 5.0;
          const cols = Math.floor((w - 16) / pitch);
          const x0 = (w - cols * pitch) / 2;
          const rows = 14;
          const c = still ? w * 0.48 : moundCentre(t);
          for (let ci = 0; ci < cols; ci += 1) {
            const x = x0 + (ci + 0.5) * pitch;
            const hp = env * 46 * shape(x, t, still);
            const floor = env * Math.exp(-(((x - c) / (w * 0.33)) ** 8));
            for (let r = 0; r < rows; r += 1) {
              const yc = r * pitch + pitch / 2;
              const d = hp - yc;
              let lv =
                d > 0 ? clamp01(d / (26 * Math.max(0.45, env)) + 0.14) : -1;
              if (r === 0 && floor > 0.2) {
                lv = Math.max(
                  lv,
                  0.14 + 0.35 * floor * (0.6 + 0.4 * Math.sin(ci * 1.7 + t * 6))
                );
              }
              let rad: number;
              let alpha: number;
              if (lv < 0) {
                if (d < -10 || still || Math.abs(x - c) > w * 0.34) continue;
                const seed =
                  Math.sin((ci * rows + r) * 12.9898 + Math.floor(t * 9) * 78.233) *
                  43758.5453;
                if (seed - Math.floor(seed) > 0.12 * env) continue;
                rad = 0.6;
                alpha = 0.35 * env;
              } else {
                const n = still ? 0.72 : hn(ci, r, Math.floor(t * 12));
                if (r > 0 && n < 0.34 * (1 - lv)) continue;
                const q = clamp01(lv * (0.35 + 0.9 * n));
                rad = 0.5 + 1.65 * q ** 1.25;
                alpha = (0.35 + 0.65 * q) * Math.min(1, env * 3);
              }
              ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(x, base - yc + 2, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      if (!reduced) {
        while (e.spawned < ws.length && t >= (tl.spawns[e.spawned] ?? Infinity)) {
          const i = e.spawned;
          e.spawned += 1;
          const el = wordRefs.current[i];
          if (!el) continue;
          const cr = card.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          const tx = r.left - cr.left;
          const ty = r.top - cr.top + r.height / 2;
          const n = Math.min(24, 12 + Math.round((ws[i]?.length ?? 4) * 1.8));
          const c = moundCentre(t);
          for (let k = 0; k < n; k += 1) {
            const sx = c + (Math.random() - 0.5) * w * 0.13;
            const sy = base - env * 46 * shape(sx, t, false) + 4;
            const x1 = tx + Math.random() * r.width;
            const y1 = ty + (Math.random() - 0.5) * r.height * 0.7;
            e.particles.push({
              word: i,
              born: (tl.spawns[i] ?? t) + Math.random() * 0.22,
              dur: 0.36 + Math.random() * 0.18,
              x0: sx,
              y0: sy,
              cx: (sx + x1) / 2 + (Math.random() - 0.3) * 44,
              cy: Math.min(sy, y1) - 6 - Math.random() * 20,
              x1,
              y1,
              size:
                v === "glyph"
                  ? 1.5 + Math.random() * 1.1
                  : 0.9 + Math.random() * 0.8,
            });
          }
        }

        const at = (p: Particle, u: number): [number, number] => {
          const q = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
          const a = 1 - q;
          return [
            a * a * p.x0 + 2 * a * q * p.cx + q * q * p.x1,
            a * a * p.y0 + 2 * a * q * p.cy + q * q * p.y1,
          ];
        };

        const keep: Particle[] = [];
        for (const p of e.particles) {
          const age = t - p.born;
          if (age < 0) {
            keep.push(p);
            continue;
          }
          const u = age / p.dur;
          if (u > 1.4) continue;
          keep.push(p);
          const fade = u <= 1 ? 1 : 1 - (u - 1) / 0.4;
          const [x, y] = at(p, Math.min(1, u));
          const jx = u > 1 ? (Math.random() - 0.5) * 1.5 : 0;
          const jy = u > 1 ? (Math.random() - 0.5) * 1.5 : 0;
          // Scrawl rule: solid stroke streaks instead of canvas gradients.
          if (u > 0.05 && u < 1) {
            const [bx, by] = at(p, Math.max(0, u - 0.08));
            ctx.strokeStyle = `rgba(${col},${(0.32 * fade).toFixed(3)})`;
            ctx.lineWidth = p.size * 0.7;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(x, y);
            ctx.stroke();
          }
          ctx.fillStyle = `rgba(${col},${(0.92 * fade).toFixed(3)})`;
          if (v === "glyph") {
            ctx.fillRect(
              x + jx - p.size / 2,
              y + jy - p.size / 2,
              p.size,
              p.size
            );
          } else {
            ctx.beginPath();
            ctx.arc(x + jx, y + jy, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        e.particles = keep;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener?.("change", onMq);
    };
  }, [begin]);

  const live = phase === "listening" || phase === "thinking";
  const statusRef = useRef("0:00");
  if (phase === "thinking") statusRef.current = "thinking";
  else if (phase === "listening") {
    statusRef.current = `0:${String(Math.min(59, seconds)).padStart(2, "0")}`;
  }
  const status = statusRef.current;
  const label =
    phase === "listening"
      ? "Stop dictation"
      : phase === "thinking"
        ? "Transcribing"
        : "Start dictation";

  const btnTone =
    phase === "listening"
      ? "scrawl-voice__btn--listening"
      : phase === "thinking"
        ? "scrawl-voice__btn--thinking"
        : "scrawl-voice__btn--idle";

  return (
    <div
      className={`scrawl-voice-wrap ${className}`.trim()}
      style={{ height }}
    >
      <div ref={cardRef} className="scrawl-voice">
        <div className="scrawl-voice__text m-text-5" aria-live="polite">
          <span
            ref={idlePhRef}
            aria-hidden={phase !== "idle"}
            className="scrawl-voice__ph"
            style={{ opacity: 1 }}
          >
            {placeholder}
          </span>
          <span
            ref={listenPhRef}
            aria-hidden
            className="scrawl-voice__ph"
            style={{ opacity: 0 }}
          >
            {listeningLabel}
          </span>
          <p className="scrawl-voice__words">
            {words.map((wd, i) => (
              <Fragment key={i}>
                <span
                  ref={(el) => {
                    wordRefs.current[i] = el;
                  }}
                  className="scrawl-voice__word"
                  style={{ opacity: 0 }}
                >
                  {wd}
                </span>
                {i < words.length - 1 ? " " : null}
              </Fragment>
            ))}
          </p>
        </div>

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="scrawl-voice__canvas"
        />

        <div
          className={`scrawl-voice__status tabular-nums ${live ? "is-live" : ""}`}
          aria-hidden={!live}
        >
          <span
            className={`scrawl-voice__dot ${status === "thinking" ? "is-pulse" : ""}`}
          />
          <span>{status}</span>
        </div>

        <button
          ref={buttonRef}
          type="button"
          onClick={onPress}
          aria-label={label}
          className={`scrawl-voice__btn ${btnTone}`}
        >
          <span className={`scrawl-voice__icon ${!live ? "is-shown" : ""}`}>
            <Icon name="mic" size={18} />
          </span>
          <span
            className={`scrawl-voice__icon ${phase === "listening" ? "is-shown" : ""}`}
          >
            <Icon name="stop" size={16} />
          </span>
          <span
            className={`scrawl-voice__icon ${phase === "thinking" ? "is-shown" : ""}`}
          >
            <span className="scrawl-voice__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}

export default GlyphMoundVoiceInput;
