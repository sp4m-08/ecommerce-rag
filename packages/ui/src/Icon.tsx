import type { SVGProps } from "react";

export type IconName =
  | "arrow-down-right"
  | "arrow-right"
  | "arrow-up-right"
  | "bag"
  | "chat"
  | "check"
  | "chevron-down"
  | "chip"
  | "close"
  | "compare"
  | "external"
  | "info"
  | "layers"
  | "menu"
  | "mic"
  | "minus"
  | "package"
  | "play"
  | "plus"
  | "search"
  | "send"
  | "shield"
  | "sliders"
  | "stop"
  | "trash"
  | "truck"
  | "user"
  | "warning"
  | "zap";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

const PATHS: Record<IconName, string> = {
  "arrow-down-right": "M7 7l10 10M17 9v8H9",
  "arrow-right": "M4 12h15M13 6l6 6-6 6",
  "arrow-up-right": "M7 17L17 7M9 7h8v8",
  bag: "M5 8h14l-1 13H6z M9 8V6a3 3 0 0 1 6 0v2",
  chat: "M4 5h16v11H8l-4 4z",
  check: "M5 12l5 5L19 7",
  "chevron-down": "M6 9l6 6 6-6",
  chip: "M7 7h10v10H7z M10 3v4 M14 3v4 M10 17v4 M14 17v4 M3 10h4 M3 14h4 M17 10h4 M17 14h4",
  close: "M6 6l12 12M18 6L6 18",
  compare: "M4 7h10M10 4l4 3-4 3M20 17H10M14 14l-4 3 4 3",
  external: "M14 4h6v6M10 14L20 4M19 14v5H5V5h5",
  info: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 11v5 M12 8h.01",
  layers: "M12 4l9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5 M3 16l9 4.5 9-4.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  mic: "M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v3",
  minus: "M5 12h14",
  package: "M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8",
  play: "M8 6l10 6-10 6z",
  plus: "M12 5v14M5 12h14",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M15.5 15.5L20 20",
  send: "M4 12l16-7-4 14-4-5z M12 14l8-9",
  shield: "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z",
  sliders: "M4 7h16M8 4v6M4 17h16M15 14v6",
  stop: "M7 7h10v10H7z",
  trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  truck: "M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M17 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  user: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M5 20a7 7 0 0 1 14 0",
  warning: "M12 4l9 16H3z M12 10v4 M12 17h.01",
  zap: "M13 3L5 14h6l-1 7 9-11h-6z",
};

export function Icon({ name, size = 18, className = "", ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
