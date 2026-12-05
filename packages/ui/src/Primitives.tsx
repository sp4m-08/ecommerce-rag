import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export interface ScrawlButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "cobalt" | "yellow" | "circle";
  icon?: IconName;
  children?: ReactNode;
}

export function ScrawlButton({
  variant = "primary",
  icon,
  className = "",
  children,
  type = "button",
  ...rest
}: ScrawlButtonProps) {
  if (variant === "circle") {
    return (
      <button type={type} className={`m-btn-3 ${className}`.trim()} {...rest}>
        {icon ? <Icon name={icon} size={18} /> : children}
      </button>
    );
  }

  if (variant === "secondary") {
    return (
      <button type={type} className={`m-btn-2 ${className}`.trim()} {...rest}>
        <span className="m-btn-2__icon" aria-hidden="true">
          <Icon name={icon ?? "play"} size={14} />
        </span>
        <span>{children}</span>
      </button>
    );
  }

  const toneClass =
    variant === "cobalt" ? "m-btn--cobalt" : variant === "yellow" ? "m-btn--yellow" : "";

  return (
    <button type={type} className={`m-btn ${toneClass} ${className}`.trim()} {...rest}>
      <span>{children}</span>
      {icon ? <Icon name={icon} size={18} className="m-btn__icon" /> : null}
    </button>
  );
}

export interface ScrawlLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  active?: boolean;
  children: ReactNode;
}

export function ScrawlLink({ active, className = "", children, ...rest }: ScrawlLinkProps) {
  return (
    <a className={`m-link ${className}`.trim()} data-active={active ? "true" : undefined} {...rest}>
      <span>{children}</span>
      <svg className="m-link__line" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 6c14-5 22 4 36 0s24-5 38 0 26 4 42-1" />
      </svg>
    </a>
  );
}

export function TapeLabel({
  tone = "white",
  className = "",
  children,
}: {
  tone?: "white" | "yellow" | "orange" | "cobalt";
  className?: string;
  children: ReactNode;
}) {
  const toneClass = tone === "white" ? "" : `m-tape--${tone}`;
  return <span className={`m-tape ${toneClass} ${className}`.trim()}>{children}</span>;
}

export function StatusBadge({
  tone = "outline",
  icon,
  className = "",
  children,
}: {
  tone?: "outline" | "yellow" | "orange" | "cobalt" | "ink";
  icon?: IconName;
  className?: string;
  children: ReactNode;
}) {
  const toneClass = tone === "outline" ? "" : `m-badge--${tone}`;
  return (
    <span className={`m-badge ${toneClass} ${className}`.trim()}>
      {icon ? <Icon name={icon} size={13} /> : null}
      <span>{children}</span>
    </span>
  );
}

export function StickerFrame({
  className = "",
  tilt,
  children,
}: {
  className?: string;
  tilt?: string;
  children: ReactNode;
}) {
  return (
    <figure className={`m-sticker ${className}`.trim()} style={tilt ? { transform: `rotate(${tilt})` } : undefined}>
      <div className="m-sticker__inner">{children}</div>
    </figure>
  );
}

export function RuledSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid-skeleton" aria-busy="true" aria-label="Loading catalog items">
      {Array.from({ length: count }).map((_, index) => (
        <div className="m-skeleton-card" key={index}>
          <div className="m-skeleton-frame" />
          <div className="m-skeleton-line" style={{ width: "78%" }} />
          <div className="m-skeleton-line" style={{ width: "52%" }} />
          <div className="m-skeleton-line" style={{ width: "36%" }} />
        </div>
      ))}
    </div>
  );
}
