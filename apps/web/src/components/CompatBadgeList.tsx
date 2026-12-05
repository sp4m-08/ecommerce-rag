import { useEffect, useRef } from "react";
import { Icon, StatusBadge, TapeLabel } from "@ecommerce/ui";
import type { CompatIssue } from "../lib/compat";

export function CompatBadgeList({ issues, animateMarkers = true }: { issues: CompatIssue[]; animateMarkers?: boolean }) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!animateMarkers || !listRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("../motion/gsapMotion").then((motion) => {
      if (cancelled || !listRef.current) return;
      cleanup = motion.animateCompatMarkers(listRef.current);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [issues, animateMarkers]);

  return (
    <ul className="compat-list" ref={listRef}>
      {issues.map((issue, index) => {
        const badge =
          issue.severity === "error" ? (
            <TapeLabel tone="orange" className="compat-label">
              <Icon name="warning" size={14} />
              <span>Error</span>
            </TapeLabel>
          ) : issue.severity === "warning" ? (
            <TapeLabel tone="yellow" className="compat-label">
              <Icon name="warning" size={14} />
              <span>Warning</span>
            </TapeLabel>
          ) : issue.severity === "info" ? (
            <StatusBadge tone="cobalt" icon="info">
              Note
            </StatusBadge>
          ) : (
            <StatusBadge tone="ink" icon="check">
              Compatible
            </StatusBadge>
          );

        return (
          <li key={`${issue.rule_id}-${index}`} className={`compat-row compat-row--${issue.severity}`}>
            <div className="compat-row__head">
              {badge}
              <span className="m-text-5 compat-row__rule">{issue.rule_id}</span>
            </div>
            <p className="m-text-6 compat-row__msg">
              {issue.message}
              {issue.severity === "error" ? (
                <svg
                  className="compat-marker"
                  data-compat-marker=""
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M2 8c48-5 98 3 196-3" />
                </svg>
              ) : null}
            </p>
            {issue.suggested_fix ? (
              <p className="m-text-5 compat-row__fix">Fix: {issue.suggested_fix}</p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
