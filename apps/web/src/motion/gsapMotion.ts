import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

export function refreshMotionTriggers() {
  if (typeof document === "undefined") return;
  const ready = document.fonts?.ready ?? Promise.resolve();
  ready.then(() => {
    requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
  });
}

// Idea: Deal catalog and search product cards onto paper in staggered batches while keeping the top row visible at once.
export function setupCatalogBatch(container: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const cards = gsap.utils.toArray<HTMLElement>(".product-card", container);
    if (!cards.length) return;

    const firstRowTop = cards[0]?.getBoundingClientRect().top ?? 0;
    const immediate: HTMLElement[] = [];
    const deferred: HTMLElement[] = [];

    for (const card of cards) {
      if (Math.abs(card.getBoundingClientRect().top - firstRowTop) < 80) {
        immediate.push(card);
      } else {
        deferred.push(card);
      }
    }

    if (immediate.length) {
      gsap.from(immediate, {
        y: 16,
        rotation: 1,
        duration: 0.36,
        stagger: 0.05,
        ease: "back.out(1.6)",
        clearProps: "transform",
      });
    }

    if (deferred.length) {
      ScrollTrigger.batch(deferred, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          gsap.fromTo(
            batch,
            { y: 18, rotation: 1 },
            {
              y: 0,
              rotation: 0,
              duration: 0.36,
              stagger: 0.06,
              ease: "back.out(1.5)",
              overwrite: true,
              clearProps: "transform",
            }
          );
        },
      });
    }
  });
  return () => mm.revert();
}

// Idea: Fly a clipped product sticker to the bag icon in the nav and bump the bag count on landing.
export function flyStickerToBag(sourceEl: HTMLElement | null) {
  if (typeof window === "undefined") return;
  if (window.matchMedia(REDUCED_QUERY).matches) return;
  const bagTarget = document.querySelector<HTMLElement>("[data-bag-target]");
  if (!sourceEl || !bagTarget) return;

  const fromRect = sourceEl.getBoundingClientRect();
  const toRect = bagTarget.getBoundingClientRect();
  if (!fromRect.width || !toRect.width) return;

  const clone = document.createElement("div");
  clone.className = "flying-sticker";
  clone.style.left = `${fromRect.left}px`;
  clone.style.top = `${fromRect.top}px`;
  clone.style.width = `${Math.min(fromRect.width, 96)}px`;
  clone.style.height = `${Math.min(fromRect.height, 72)}px`;
  document.body.appendChild(clone);

  const dx = toRect.left + toRect.width / 2 - (fromRect.left + Math.min(fromRect.width, 96) / 2);
  const dy = toRect.top + toRect.height / 2 - (fromRect.top + Math.min(fromRect.height, 72) / 2);

  const tl = gsap.timeline({
    onComplete: () => {
      clone.remove();
    },
  });

  tl.to(clone, {
    x: dx,
    y: dy,
    scale: 0.28,
    rotation: -14,
    opacity: 0.85,
    duration: 0.44,
    ease: "power2.inOut",
  }).fromTo(
    bagTarget,
    { scale: 1 },
    { scale: 1.22, duration: 0.16, yoyo: true, repeat: 1, ease: "back.out(2.4)", clearProps: "transform" },
    "-=0.08"
  );
}

// Idea: Slap the docked chat sheet onto the desk with a springy settle.
export function animateChatPanelEnter(panel: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(panel, {
      y: 28,
      scale: 0.96,
      rotation: 1.2,
      autoAlpha: 0,
      duration: 0.34,
      ease: "back.out(1.8)",
      clearProps: "transform",
    });
  });
  return () => mm.revert();
}

// Idea: Deal BOM rows onto the taped kit note one by one and draw compatibility marker underlines.
export function animateKitProposalIn(container: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const rows = gsap.utils.toArray<HTMLElement>("[data-kit-row]", container);
    if (rows.length) {
      gsap.from(rows, {
        y: 12,
        autoAlpha: 0,
        duration: 0.28,
        stagger: 0.06,
        ease: "power2.out",
        clearProps: "transform",
      });
    }

    const markers = gsap.utils.toArray<SVGPathElement>("[data-compat-marker] path", container);
    for (const path of markers) {
      const length = Math.ceil(path.getTotalLength ? path.getTotalLength() : 160) + 2;
      gsap.fromTo(
        path,
        { strokeDasharray: length, strokeDashoffset: length },
        { strokeDashoffset: 0, duration: 0.52, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }
      );
    }
  });
  return () => mm.revert();
}

// Idea: Draw the orange marker underline stroke across flagged compatibility errors.
export function animateCompatMarkers(container: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const paths = gsap.utils.toArray<SVGPathElement>("[data-compat-marker] path", container);
    paths.forEach((path, index) => {
      const length = Math.ceil(path.getTotalLength ? path.getTotalLength() : 160) + 2;
      gsap.fromTo(
        path,
        { strokeDasharray: length, strokeDashoffset: length },
        {
          strokeDashoffset: 0,
          duration: 0.5,
          delay: index * 0.08,
          ease: "power2.inOut",
          clearProps: "strokeDasharray,strokeDashoffset",
        }
      );
    });
  });
  return () => mm.revert();
}

// Idea: Slide and settle PDP gallery views when switching front, pinout, and footprint angles.
export function animateGallerySwap(target: HTMLElement) {
  if (typeof window === "undefined" || window.matchMedia(REDUCED_QUERY).matches) return;
  gsap.fromTo(
    target,
    { x: 18, autoAlpha: 0.5 },
    { x: 0, autoAlpha: 1, duration: 0.28, ease: "power2.out", clearProps: "transform" }
  );
}

// Idea: Draw the active callout ring on the featured board diagram when the visitor picks a pin detail.
export function animateBoardRingDraw(ring: SVGEllipseElement | null) {
  if (!ring || typeof window === "undefined" || window.matchMedia(REDUCED_QUERY).matches) return;
  const length = Math.ceil(ring.getTotalLength ? ring.getTotalLength() : 280) + 2;
  gsap.fromTo(
    ring,
    { strokeDasharray: length, strokeDashoffset: length },
    { strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut" }
  );
}

// Idea: Slide cart drawer rows in staggered and tick the subtotal smoothly on open or quantity updates.
export function animateCartDrawerEnter(drawer: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const rows = gsap.utils.toArray<HTMLElement>("[data-cart-row]", drawer);
    gsap.from(drawer, {
      x: 36,
      autoAlpha: 0,
      duration: 0.28,
      ease: "power2.out",
      clearProps: "transform",
    });
    if (rows.length) {
      gsap.from(rows, {
        x: 16,
        autoAlpha: 0,
        duration: 0.26,
        stagger: 0.05,
        delay: 0.06,
        ease: "power2.out",
        clearProps: "transform",
      });
    }
  });
  return () => mm.revert();
}

// Idea: Subtle 140ms paper settle when switching storefront routes.
export function animateRouteTransition(pageEl: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.fromTo(
      pageEl,
      { autoAlpha: 0.72, y: 6 },
      { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out", clearProps: "transform,opacity,visibility" }
    );
  });
  return () => mm.revert();
}
