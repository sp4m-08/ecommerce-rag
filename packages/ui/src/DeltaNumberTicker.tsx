import * as React from "react";
import { Icon } from "./Icon";

export type DeltaDirection = "up" | "down";
export type DeltaGoodDirection = "up" | "down" | "neutral";
export type DeltaTrend = "good" | "bad" | "neutral";
export type DeltaNumberFormat = Intl.NumberFormatOptions | ((value: number) => string);

export type DeltaNumberTickerProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
  value: number;
  previousValue?: number;
  format?: DeltaNumberFormat;
  formatDelta?: (delta: number) => string;
  locale?: string;
  label?: string;
  goodDirection?: DeltaGoodDirection;
  showChip?: boolean;
  showAbsolute?: boolean;
  showPercent?: boolean;
  percentDigits?: number;
  ghost?: boolean;
  ghostDuration?: number;
  tooltip?: boolean;
  changedAt?: string;
  duration?: number;
  stagger?: number;
  compact?: boolean;
  valueClassName?: string;
  onSettle?: (value: number) => void;
};

type Group = "lead" | "int" | "frac" | "tail";
type Cell = { key: string; char: string; kind: "digit" | "glyph"; group: Group; order: number };
type Layout = { text: string; cells: Cell[]; byKey: Record<string, Cell>; digits: number; intDigits: number };
type Formatter = { text: (value: number) => string; parts: ((value: number) => Intl.NumberFormatPart[]) | null };
type ChipState = {
  id: number;
  basis: number;
  abs: string | null;
  pct: string | null;
  trend: DeltaTrend;
  direction: DeltaDirection;
  from: string;
  leaving: boolean;
  animate: boolean;
};
type GhostState = { id: number; text: string; out: boolean };

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";
const EASE_FLIGHT = "cubic-bezier(0.65, 0, 0.35, 1)";
const STRIP = [..."01234567890123456789"];

const isDigit = (char: string) => char >= "0" && char <= "9";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(true);
  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

function createFormatter(format: DeltaNumberFormat | undefined, locale: string): Formatter {
  if (typeof format === "function") return { text: format, parts: null };
  const intl = new Intl.NumberFormat(locale, format);
  return { text: (value) => intl.format(value), parts: (value) => intl.formatToParts(value) };
}

function createDeltaFormatter(format: DeltaNumberFormat | undefined, locale: string): (delta: number) => string {
  const source = typeof format === "function" || !format ? {} : format;
  const intl = new Intl.NumberFormat(locale, {
    minimumFractionDigits: source.minimumFractionDigits,
    maximumFractionDigits: source.maximumFractionDigits,
    useGrouping: source.useGrouping,
    notation: source.notation,
    compactDisplay: source.compactDisplay,
    signDisplay: "exceptZero",
  });
  return (delta) => intl.format(delta);
}

function splitParts(parts: Intl.NumberFormatPart[]) {
  let lead = "";
  let integer = "";
  let fraction = "";
  let tail = "";
  let stage = 0;
  for (const part of parts) {
    if ((part.type === "integer" || part.type === "group") && stage <= 1) {
      stage = 1;
      integer += part.value;
      continue;
    }
    if ((part.type === "decimal" || part.type === "fraction") && stage >= 1 && stage <= 2) {
      stage = 2;
      fraction += part.value;
      continue;
    }
    if (stage === 0) lead += part.value;
    else {
      stage = 3;
      tail += part.value;
    }
  }
  return { lead, integer, fraction, tail };
}

function splitText(text: string) {
  let first = -1;
  let last = -1;
  for (let index = 0; index < text.length; index++) {
    if (isDigit(text[index] ?? "")) {
      if (first < 0) first = index;
      last = index;
    }
  }
  if (first < 0) return { lead: text, integer: "", fraction: "", tail: "" };
  const body = text.slice(first, last + 1);
  const dot = body.lastIndexOf(".");
  const hasFraction = dot > 0 && [...body.slice(dot + 1)].every(isDigit);
  return {
    lead: text.slice(0, first),
    integer: hasFraction ? body.slice(0, dot) : body,
    fraction: hasFraction ? body.slice(dot) : "",
    tail: text.slice(last + 1),
  };
}

function buildLayout(value: number, formatter: Formatter): Layout {
  const text = formatter.text(value);
  const { lead, integer, fraction, tail } = formatter.parts
    ? splitParts(formatter.parts(value))
    : splitText(text);
  const cells: Cell[] = [];
  const push = (group: Group, chars: string, keyOf: (index: number, length: number) => string) => {
    const list = [...chars];
    list.forEach((char, index) =>
      cells.push({
        key: keyOf(index, list.length),
        char,
        kind: isDigit(char) ? "digit" : "glyph",
        group,
        order: 0,
      })
    );
  };
  push("lead", lead, (index) => `l${index}`);
  push("int", integer, (index, length) => `i${length - 1 - index}`);
  push("frac", fraction, (index) => `f${index}`);
  push("tail", tail, (index) => `t${index}`);
  let order = 0;
  for (let index = cells.length - 1; index >= 0; index--) {
    const cell = cells[index];
    if (cell && cell.kind === "digit") {
      cell.order = order;
      order += 1;
    }
  }
  const byKey: Record<string, Cell> = {};
  for (const cell of cells) byKey[cell.key] = cell;
  return { text, cells, byKey, digits: order, intDigits: [...integer].filter(isDigit).length };
}

export function rollRange(from: number, to: number, up: boolean): [number, number] {
  let start = from;
  let target = up ? to : to + 10;
  if (up) {
    while (target <= start) target += 10;
  } else {
    while (target >= start) target -= 10;
  }
  if (target > 19) {
    target -= 10;
    start -= 10;
  }
  if (target < 0) {
    target += 10;
    start += 10;
  }
  return [start, target];
}

function trendOf(delta: number, goodDirection: DeltaGoodDirection): DeltaTrend {
  if (delta === 0 || goodDirection === "neutral") return "neutral";
  return (goodDirection === "up") === delta > 0 ? "good" : "bad";
}

const indexOf = (key: string) => Number(key.slice(1));

type CellViewProps = {
  cell: Cell;
  direction: DeltaDirection | "none";
  duration: number;
  stagger: number;
  reduced: boolean;
  grow: boolean;
  leaving: boolean;
  onGone: (key: string) => void;
};

function CellView({
  cell,
  direction,
  duration,
  stagger,
  reduced,
  grow,
  leaving,
  onGone,
}: CellViewProps) {
  const nodeRef = React.useRef<HTMLSpanElement | null>(null);
  const stripRef = React.useRef<HTMLSpanElement | null>(null);
  const digit = cell.kind === "digit";
  const shown = React.useRef(grow && digit ? 0 : Number(cell.char));
  const delay = cell.order * stagger;

  React.useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!grow || !node || reduced || typeof node.animate !== "function") return;
    const width = node.getBoundingClientRect().width;
    const animation = node.animate(
      [
        { width: "0px", opacity: 0 },
        { width: `${width}px`, opacity: 1 },
      ],
      { duration, delay, easing: EASE, fill: "backwards" }
    );
    return () => animation.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useLayoutEffect(() => {
    if (!digit) return;
    const strip = stripRef.current;
    const to = Number(cell.char);
    let from = shown.current;
    shown.current = to;
    if (!strip) return;
    const running = strip.getAnimations().filter((animation) => animation.playState === "running");
    if (running.length) {
      const matrix = /matrix\(([^)]+)\)/.exec(getComputedStyle(strip).transform);
      const ty = matrix ? Number(matrix[1]?.split(",")[5]) : Number.NaN;
      const glyph = strip.offsetHeight / STRIP.length;
      if (Number.isFinite(ty) && glyph > 0) from = Math.min(19, Math.max(0, -ty / glyph));
      for (const animation of running) animation.cancel();
    }
    strip.style.transform = `translateY(-${to * 5}%)`;
    if (reduced || direction === "none" || typeof strip.animate !== "function" || (from === to && !running.length)) {
      return;
    }
    const [start, end] = rollRange(from, to, direction === "up");
    strip.animate(
      [{ transform: `translateY(-${start * 5}%)` }, { transform: `translateY(-${end * 5}%)` }],
      { duration, delay, easing: EASE, fill: "backwards" }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cell.char]);

  React.useLayoutEffect(() => {
    if (!leaving) return;
    const node = nodeRef.current;
    if (!node || reduced || typeof node.animate !== "function") {
      onGone(cell.key);
      return;
    }
    const width = node.getBoundingClientRect().width;
    const animation = node.animate(
      [
        { width: `${width}px`, opacity: 1 },
        { width: "0px", opacity: 0 },
      ],
      { duration: Math.max(1, duration * 0.7), easing: EASE_IN, fill: "forwards" }
    );
    animation.onfinish = () => onGone(cell.key);
    return () => animation.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <span
      ref={nodeRef}
      data-cell={cell.key}
      data-kind={cell.kind}
      data-digit={digit ? cell.char : undefined}
      data-leaving={leaving ? "true" : undefined}
      className={`scrawl-ticker__cell ${digit ? "scrawl-ticker__cell--digit" : "scrawl-ticker__cell--glyph"}`}
    >
      {digit ? (
        <>
          <span className="scrawl-ticker__spacer" aria-hidden="true">
            0
          </span>
          <span
            ref={stripRef}
            data-strip
            className="scrawl-ticker__strip"
            style={{ transform: `translateY(-${Number(cell.char) * 5}%)` }}
          >
            {STRIP.map((glyph, index) => (
              <span key={index} className="scrawl-ticker__strip-glyph">
                {glyph}
              </span>
            ))}
          </span>
        </>
      ) : (
        cell.char
      )}
    </span>
  );
}

type ChipProps = {
  chip: ChipState;
  reduced: boolean;
  valueRef: React.RefObject<HTMLSpanElement | null>;
  onGone: (id: number) => void;
};

function Chip({ chip, reduced, valueRef, onGone }: ChipProps) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const [state, setState] = React.useState(chip.animate && !reduced ? "entering" : "settled");

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !chip.animate || typeof node.animate !== "function") return;
    if (reduced) {
      const fade = node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      return () => fade.cancel();
    }
    const to = node.getBoundingClientRect();
    const from = valueRef.current ? valueRef.current.getBoundingClientRect() : to;
    const dx = from.left - to.left;
    const dy = from.bottom + 6 - to.top;
    // Scrawl layering rule: transform only, zero drop shadows or gradients.
    const animation = node.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(0.92)`, opacity: 0 },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 4}px) scale(1.03)`, opacity: 1, offset: 0.55 },
        { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
      ],
      { duration: 380, easing: EASE_FLIGHT }
    );
    animation.onfinish = () => setState("settled");
    return () => animation.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useLayoutEffect(() => {
    if (!chip.leaving) return;
    const node = ref.current;
    if (!node || reduced || typeof node.animate !== "function") {
      onGone(chip.id);
      return;
    }
    setState("leaving");
    const out = node.animate(
      [
        { transform: "translateX(0px)", opacity: 1 },
        { transform: "translateX(10px)", opacity: 0 },
      ],
      { duration: 180, easing: EASE_IN, fill: "forwards" }
    );
    out.onfinish = () => onGone(chip.id);
    return () => out.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chip.leaving]);

  return (
    <span
      ref={ref}
      data-chip
      data-trend={chip.trend}
      data-direction={chip.direction}
      data-state={state}
      aria-hidden="true"
      className={`scrawl-ticker__chip scrawl-ticker__chip--${chip.trend} m-text-5`}
    >
      <Icon name={chip.direction === "up" ? "arrow-up-right" : "arrow-down-right"} size={13} />
      {chip.abs && <span data-chip-abs>{chip.abs}</span>}
      {chip.abs && chip.pct && <span aria-hidden="true">/</span>}
      {chip.pct && <span data-chip-pct>{chip.pct}</span>}
    </span>
  );
}

function Ghost({
  ghost,
  reduced,
  onGone,
}: {
  ghost: GhostState;
  reduced: boolean;
  onGone: (id: number) => void;
}) {
  const ref = React.useRef<HTMLSpanElement | null>(null);

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node || typeof node.animate !== "function") return;
    const animation = reduced
      ? node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" })
      : node.animate(
          [
            { opacity: 0, transform: "translateY(-4px)" },
            { opacity: 1, transform: "translateY(0px)" },
          ],
          { duration: 280, delay: 100, easing: EASE, fill: "backwards" }
        );
    return () => animation.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useLayoutEffect(() => {
    if (!ghost.out) return;
    const node = ref.current;
    if (!node || typeof node.animate !== "function") {
      onGone(ghost.id);
      return;
    }
    const animation = node.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: reduced ? 140 : 360,
      easing: "ease-in",
      fill: "forwards",
    });
    animation.onfinish = () => onGone(ghost.id);
    return () => animation.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghost.out]);

  return (
    <span ref={ref} data-ghost data-state={ghost.out ? "out" : "in"} aria-hidden="true" className="scrawl-ticker__ghost">
      was {ghost.text}
    </span>
  );
}

export const DeltaNumberTicker = React.forwardRef<HTMLDivElement, DeltaNumberTickerProps>(
  function DeltaNumberTicker(
    {
      value,
      previousValue,
      format,
      formatDelta,
      locale = "en-IN",
      label,
      goodDirection = "up",
      showChip = true,
      showAbsolute = true,
      showPercent = false,
      percentDigits = 1,
      ghost: ghostEnabled = true,
      ghostDuration = 1200,
      tooltip = false,
      changedAt,
      duration = 420,
      stagger = 20,
      compact = false,
      valueClassName = "",
      onSettle,
      className = "",
      tabIndex,
      ...rest
    },
    ref
  ) {
    const reduced = useReducedMotion();
    const baseId = React.useId();
    const labelId = `${baseId}-label`;
    const liveId = `${baseId}-live`;
    const formatKey = typeof format === "function" ? format : JSON.stringify(format ?? null);
    const formatter = React.useMemo(() => createFormatter(format, locale), [formatKey, locale]);
    const deltaText = React.useMemo(
      () => formatDelta ?? createDeltaFormatter(format, locale),
      [formatDelta, formatKey, locale]
    );
    const percentText = React.useMemo(
      () =>
        new Intl.NumberFormat(locale, {
          minimumFractionDigits: percentDigits,
          maximumFractionDigits: percentDigits,
          signDisplay: "exceptZero",
        }),
      [locale, percentDigits]
    );
    const layout = React.useMemo(() => buildLayout(value, formatter), [value, formatter]);

    const [chips, setChips] = React.useState<ChipState[]>([]);
    const [leaving, setLeaving] = React.useState<Cell[]>([]);
    const [ghost, setGhost] = React.useState<GhostState | null>(null);
    const [rolling, setRolling] = React.useState(false);
    const [last, setLast] = React.useState<{
      direction: DeltaDirection | "none";
      trend: DeltaTrend | "flat";
    }>({ direction: "none", trend: "flat" });
    const [announce, setAnnounce] = React.useState("");
    const [hover, setHover] = React.useState(false);

    const valueRef = React.useRef<HTMLSpanElement | null>(null);
    const shownRef = React.useRef(value);
    const cellsRef = React.useRef(layout.byKey);
    const basisRef = React.useRef(previousValue);
    const mountedRef = React.useRef(false);
    const chipId = React.useRef(0);
    const settleTimer = React.useRef(0);
    const ghostTimer = React.useRef(0);

    const shownValue = shownRef.current;
    const previousCells = cellsRef.current;
    const direction: DeltaDirection | "none" =
      value > shownValue ? "up" : value < shownValue ? "down" : "none";

    const makeChip = (basis: number, animate: boolean): ChipState | null => {
      if (!showChip) return null;
      const delta = value - basis;
      if (delta === 0) return null;
      const abs = showAbsolute ? deltaText(delta) : null;
      const pct = showPercent && basis !== 0 ? `${percentText.format((delta / Math.abs(basis)) * 100)}%` : null;
      if (abs === null && pct === null) return null;
      chipId.current += 1;
      return {
        id: chipId.current,
        basis,
        abs,
        pct,
        trend: trendOf(delta, goodDirection),
        direction: delta > 0 ? "up" : "down",
        from: formatter.text(basis),
        leaving: false,
        animate,
      };
    };

    const sentence = (basis: number) => {
      const delta = value - basis;
      const head = [label, layout.text].filter(Boolean).join(" ");
      if (delta === 0) return head;
      const parts = [`${delta > 0 ? "up" : "down"} ${deltaText(Math.abs(delta)).replace(/^\+/, "")}`];
      if (basis !== 0) {
        parts.push(`${percentText.format(Math.abs(delta / basis) * 100).replace(/^\+/, "")} percent`);
      }
      return `${head}, ${parts.join(", ")}`;
    };

    React.useLayoutEffect(() => {
      const from = shownRef.current;
      shownRef.current = value;
      cellsRef.current = layout.byKey;
      const basisChanged = previousValue !== basisRef.current;
      basisRef.current = previousValue;
      if (!mountedRef.current) {
        mountedRef.current = true;
        setAnnounce(sentence(value));
        if (previousValue !== undefined && previousValue !== value) {
          const initialChip = makeChip(previousValue, false);
          if (initialChip) setChips([initialChip]);
        }
        return;
      }
      if (from === value) {
        if (basisChanged && previousValue !== undefined) {
          const chip = makeChip(previousValue, false);
          setChips(chip ? [chip] : []);
          setLast({ direction: chip ? chip.direction : "none", trend: chip ? chip.trend : "flat" });
        }
        return;
      }
      const gone = Object.values(previousCells).filter(
        (cell) => !(cell.key in layout.byKey) && (cell.group === "int" || cell.group === "frac")
      );
      setLeaving((list) => [
        ...list.filter((cell) => !(cell.key in layout.byKey) && !gone.some((other) => other.key === cell.key)),
        ...(reduced ? [] : gone),
      ]);
      const basis = previousValue !== undefined ? previousValue : from;
      const chip = makeChip(basis, true);
      setChips((list) => [
        ...list.filter((other) => !other.leaving).map((other) => ({ ...other, leaving: true })),
        ...(chip ? [chip] : []),
      ]);
      if (ghostEnabled) {
        const id = chipId.current + 1000;
        setGhost({ id, text: formatter.text(from), out: false });
        window.clearTimeout(ghostTimer.current);
        ghostTimer.current = window.setTimeout(
          () => setGhost((current) => (current && current.id === id ? { ...current, out: true } : current)),
          ghostDuration + (reduced ? 0 : 280)
        );
      }
      setLast({ direction: value > from ? "up" : "down", trend: chip ? chip.trend : "flat" });
      setAnnounce(sentence(basis));
      setRolling(!reduced);
      window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(() => {
        setRolling(false);
        onSettle?.(value);
      }, reduced ? 0 : duration + stagger * Math.max(0, layout.digits - 1));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, previousValue]);

    React.useEffect(
      () => () => {
        window.clearTimeout(settleTimer.current);
        window.clearTimeout(ghostTimer.current);
      },
      []
    );

    const removeChip = React.useCallback(
      (id: number) => setChips((list) => list.filter((chip) => chip.id !== id)),
      []
    );
    const removeCell = React.useCallback(
      (key: string) => setLeaving((list) => list.filter((cell) => cell.key !== key)),
      []
    );
    const removeGhost = React.useCallback(
      (id: number) => setGhost((current) => (current && current.id === id ? null : current)),
      []
    );

    const current = chips.find((chip) => !chip.leaving) ?? null;
    const leavingInt = leaving
      .filter((cell) => cell.group === "int")
      .sort((a, b) => indexOf(b.key) - indexOf(a.key));
    const leavingFrac = leaving
      .filter((cell) => cell.group === "frac")
      .sort((a, b) => indexOf(a.key) - indexOf(b.key));

    const renderCell = (cell: Cell) => (
      <CellView
        key={cell.key}
        cell={cell}
        direction={direction}
        duration={duration}
        stagger={stagger}
        reduced={reduced}
        grow={!(cell.key in previousCells)}
        leaving={false}
        onGone={removeCell}
      />
    );
    const renderLeaving = (cell: Cell) => (
      <CellView
        key={`leaving-${cell.key}`}
        cell={cell}
        direction="none"
        duration={duration}
        stagger={stagger}
        reduced={reduced}
        grow={false}
        leaving
        onGone={removeCell}
      />
    );

    const lead = layout.cells.filter((cell) => cell.group === "lead");
    const integer = layout.cells.filter((cell) => cell.group === "int");
    const fraction = layout.cells.filter((cell) => cell.group === "frac");
    const tail = layout.cells.filter((cell) => cell.group === "tail");

    return (
      <div
        ref={ref}
        {...rest}
        data-slot="delta-number-ticker"
        data-value={value}
        data-previous={current ? current.basis : ""}
        data-trend={last.trend}
        data-direction={last.direction}
        data-rolling={rolling ? "true" : "false"}
        data-digits={layout.intDigits}
        role="group"
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={liveId}
        tabIndex={tabIndex}
        className={`scrawl-ticker ${compact ? "scrawl-ticker--compact" : ""} ${className}`}
      >
        <div className="scrawl-ticker__main">
          {label ? (
            <span id={labelId} data-label className="m-text-5 scrawl-ticker__label">
              {label}
            </span>
          ) : null}
          <span
            ref={valueRef}
            data-value-text={layout.text}
            aria-hidden="true"
            className={`scrawl-ticker__value tabular-nums ${valueClassName}`}
          >
            {lead.map(renderCell)}
            {leavingInt.map(renderLeaving)}
            {integer.map(renderCell)}
            {fraction.map(renderCell)}
            {leavingFrac.map(renderLeaving)}
            {tail.map(renderCell)}
          </span>
          {ghostEnabled ? (
            <span data-ghost-line className="scrawl-ticker__ghost-line tabular-nums m-text-5">
              {ghost ? <Ghost key={ghost.id} ghost={ghost} reduced={reduced} onGone={removeGhost} /> : null}
            </span>
          ) : null}
        </div>
        {chips.length > 0 ? (
          <span
            data-chip-slot
            className="scrawl-ticker__chip-slot"
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
          >
            {chips.map((chip) => (
              <Chip key={chip.id} chip={chip} reduced={reduced} valueRef={valueRef} onGone={removeChip} />
            ))}
            {tooltip && current ? (
              <span
                role="tooltip"
                data-tooltip
                data-shown={hover ? "true" : "false"}
                className="scrawl-ticker__tooltip m-text-5"
              >
                from {current.from}
                {changedAt ? ` at ${changedAt}` : ""}
              </span>
            ) : null}
          </span>
        ) : null}
        <span id={liveId} data-live role="status" aria-live="polite" aria-atomic="true" className="visually-hidden">
          {announce}
        </span>
      </div>
    );
  }
);

export function InrTicker({
  paise,
  previousPaise,
  showChip = false,
  ghost = false,
  goodDirection = "down",
  compact = true,
  className = "",
  valueClassName = "",
}: {
  paise: number;
  previousPaise?: number;
  showChip?: boolean;
  ghost?: boolean;
  goodDirection?: DeltaGoodDirection;
  compact?: boolean;
  className?: string;
  valueClassName?: string;
}) {
  const rupees = Math.round(paise) / 100;
  const prevRupees = previousPaise !== undefined ? Math.round(previousPaise) / 100 : undefined;
  const hasDecimals = Math.round(paise) % 100 !== 0;

  return (
    <DeltaNumberTicker
      value={rupees}
      previousValue={prevRupees}
      locale="en-IN"
      format={{
        style: "currency",
        currency: "INR",
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: hasDecimals ? 2 : 0,
      }}
      formatDelta={(deltaRupees) => {
        const prefix = deltaRupees > 0 ? "+" : "-";
        const absVal = Math.abs(Math.round(deltaRupees));
        return `${prefix}₹${absVal.toLocaleString("en-IN")}`;
      }}
      goodDirection={goodDirection}
      showChip={showChip}
      showAbsolute={showChip}
      showPercent={false}
      ghost={ghost}
      compact={compact}
      className={className}
      valueClassName={valueClassName}
    />
  );
}
