import * as React from "react";

export interface AnimatedTabItem<T extends string = string> {
  id: T;
  label: string;
}

export interface AnimatedTabsProps<T extends string = string> {
  items: readonly AnimatedTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

export function AnimatedTabs<T extends string = string>({
  items,
  value,
  onChange,
  ariaLabel,
  className = "",
}: AnimatedTabsProps<T>) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const btnRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const indicatorRef = React.useRef<HTMLSpanElement | null>(null);
  const [indicator, setIndicator] = React.useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  const measure = React.useCallback(() => {
    const list = listRef.current;
    const activeBtn = btnRefs.current[value];
    if (!list || !activeBtn) return;
    setIndicator({
      x: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [value]);

  React.useLayoutEffect(() => {
    measure();
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [measure, items]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }
    if (nextIndex >= 0) {
      event.preventDefault();
      const target = items[nextIndex];
      if (!target) return;
      onChange(target.id);
      btnRefs.current[target.id]?.focus();
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`scrawl-tabs ${className}`}
    >
      <span
        ref={indicatorRef}
        aria-hidden="true"
        className={`scrawl-tabs__pill ${indicator.ready ? "is-ready" : ""}`}
        style={{
          width: `${indicator.width}px`,
          transform: `translateX(${indicator.x}px)`,
        }}
      />
      {items.map((item, idx) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={`scrawl-tabs__btn m-text-5 ${selected ? "is-active" : ""}`}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, idx)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
