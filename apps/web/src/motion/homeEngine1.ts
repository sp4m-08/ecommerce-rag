import { useEffect } from "react";

function isLiveScrollEnabled(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.hasAttribute("data-live")
  );
}

// Engine 1 hook: measures the horizontal 4-step process track into CSS variables for view-timeline scroll.
export function useStripMetrics(sectionRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!isLiveScrollEnabled()) return;
    const section = sectionRef.current;
    if (!section) return;
    const track = section.querySelector<HTMLElement>(".pr-track");
    const steps = [...section.querySelectorAll<HTMLElement>(".pr-step")];
    if (!track || !steps.length) return;

    const measure = () => {
      const run = Math.max(1, track.scrollWidth - window.innerWidth);
      section.style.setProperty("--process-run", `${run}px`);
      steps.forEach((step, index) => {
        const start = step.offsetLeft - window.innerWidth * 0.96;
        const end = step.offsetLeft + step.offsetWidth / 2 - window.innerWidth * 0.52;
        const from = Math.min(run - 1, Math.max(0, start));
        const to = Math.max(from + 1, Math.min(run, end));
        const photo = step.querySelector<HTMLElement>(".pr-photo");
        if (!photo) return;
        photo.style.setProperty("--process-turn", `${index % 2 ? 10 : -10}deg`);
        photo.style.setProperty("--process-left", String((end - from) / Math.max(1, end - start)));
        photo.style.setProperty("--process-rest", String((end - to) / Math.max(1, end - start)));
        photo.style.setProperty("--process-from", `${from}px`);
        photo.style.setProperty("--process-to", `${to}px`);
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [sectionRef]);
}

// Engine 1 hook: prepares slap/scrawl reveal triggers and index vars without touching GSAP.
export function useDealtWall(rootRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const groups = [...root.querySelectorAll<HTMLElement>("[data-scrawl-items]")];
    for (const group of groups) {
      const children = [...group.children] as HTMLElement[];
      children.forEach((child, index) => {
        child.style.setProperty("--i", String(index));
        child.style.setProperty("--n", String(children.length));
      });
    }

    if (!isLiveScrollEnabled()) return;
    const targets = [...root.querySelectorAll<HTMLElement>("[data-scrawl-motion]")];
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [rootRef]);
}

// Engine 1 hook: writes pan/zoom CSS variables for the 4-callout featured board tour.
export function useTour(
  sectionRef: React.RefObject<HTMLElement | null>,
  onActiveChange: (index: number) => void
) {
  useEffect(() => {
    if (!isLiveScrollEnabled()) return;
    const section = sectionRef.current;
    if (!section) return;
    const head = section.querySelector<HTMLElement>(".hv-head");
    const stage = section.querySelector<HTMLElement>(".hv-stage");
    const zoom = section.querySelector<HTMLElement>(".hv-zoom");
    const items = [...section.querySelectorAll<HTMLElement>(".hv-item")];
    const rings = [...section.querySelectorAll<SVGGeometryElement>(".hv-marks ellipse")];
    if (!head || !stage || !zoom || !items.length) return;

    const S = 2.05;
    const step = 1.6;
    const duration = items.length * step + 1;
    const pan = (percent: number) =>
      `${Math.min(0, Math.max(100 - 100 * S, 100 * (0.5 - (percent / 100) * S)))}%`;

    items.forEach((item, index) => {
      const x = Number(item.dataset.x ?? 50);
      const y = Number(item.dataset.y ?? 50);
      zoom.style.setProperty(`--heavy-x${index}`, pan(x));
      zoom.style.setProperty(`--heavy-y${index}`, pan(y));
    });

    rings.forEach((ring, index) => {
      const len = Math.ceil(ring.getTotalLength ? ring.getTotalLength() : 320) + 2;
      ring.style.setProperty("--heavy-len", `${len}px`);
      ring.style.setProperty("--heavy-ring", String(index));
    });

    let before = 0;
    const measure = () => {
      const place = head.offsetTop + head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom);
      section.style.setProperty("--heavy-head", `${place}px`);
      section.style.setProperty("--heavy-stage", `${stage.offsetHeight}px`);
      before = place - (parseFloat(getComputedStyle(stage).top) || 0);
    };

    const onScroll = () => {
      if (window.innerWidth < 900) return;
      const rect = section.getBoundingClientRect();
      const total = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      const time = ((progress * total - before) / (window.innerHeight * 2.4)) * duration;
      const idx = Math.floor((time - 0.5) / step);
      if (time > 0.5 && idx >= 0 && idx < items.length && (time - 0.5) % step < step - 0.2) {
        onActiveChange(idx);
      } else {
        onActiveChange(-1);
      }
    };

    measure();
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, [sectionRef, onActiveChange]);
}

// Engine 1 hook: tracks the sweeping yellow highlighter row on the restocks board.
export function useMarker(sectionRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!isLiveScrollEnabled()) return;
    const section = sectionRef.current;
    if (!section) return;
    const list = section.querySelector<HTMLElement>(".ds-list");
    const mark = section.querySelector<HTMLElement>(".ds-mark");
    const rows = list ? [...list.querySelectorAll<HTMLElement>(".ds-row")] : [];
    if (!list || !mark || !rows.length) return;

    section.setAttribute("data-marking", "");
    let current = -1;
    let sweep: Animation | undefined;

    const indexAt = (progress: number) =>
      Math.min(rows.length - 1, Math.max(0, Math.floor(progress * rows.length)));

    const rest = (index: number) => ({
      y: `${rows[index].offsetTop}px`,
      height: rows[index].offsetHeight / (mark.offsetHeight || 92),
    });

    const write = ({ y, height }: { y: string; height: number }) => {
      mark.style.translate = `0px ${y}`;
      mark.style.scale = `1 ${height}`;
    };

    write(rest(0));

    const update = () => {
      const box = list.getBoundingClientRect();
      const vh = window.innerHeight;
      const d0 = box.top - vh * 0.62;
      const d1 = box.bottom - vh * 0.42;
      const value = d1 === d0 ? (d0 <= 0 ? 1 : 0) : Math.min(1, Math.max(0, -d0 / (d1 - d0)));
      const nextIndex = indexAt(value);
      if (nextIndex === current) return;
      current = nextIndex;
      const to = rest(nextIndex);
      const fromStyle = getComputedStyle(mark);
      const prevTranslate = fromStyle.translate || "0px 0px";
      const prevScale = fromStyle.scale || "1 1";
      sweep?.cancel();
      write(to);
      sweep = mark.animate(
        [
          { translate: prevTranslate, scale: prevScale, transformOrigin: "100% 0%", offset: 0 },
          { translate: prevTranslate, scale: "0 1", transformOrigin: "100% 0%", offset: 0.32 },
          { translate: `0px ${to.y}`, scale: `0 ${to.height}`, transformOrigin: "0% 0%", offset: 0.32 },
          { translate: `0px ${to.y}`, scale: `1 ${to.height}`, transformOrigin: "0% 0%", offset: 1 },
        ],
        { duration: 480, easing: "cubic-bezier(0.165, 0.84, 0.44, 1)" }
      );
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      sweep?.cancel();
      section.removeAttribute("data-marking");
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sectionRef]);
}
