// src/hooks/useScrollRestore.ts
import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigationType } from "react-router-dom";

interface SavedScrollState {
  scrollTop: number;
  itemId: string;
  filterKey: string;
}

const getScrollContainer = (): HTMLElement | null =>
  document.getElementById("app-scroll-container");

/**
 * Preserves the exact scroll position (and highlights the last opened item)
 * when navigating back (POP) from a detail / edit page to a list page.
 */
export function useScrollRestore(
  storageKey: string,
  filterKey: string,
  isReady: boolean
) {
  const navigationType = useNavigationType();
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const restoredRef = useRef(false);

  const saveScrollPosition = useCallback(
    (itemId: string) => {
      const container = getScrollContainer();
      const payload: SavedScrollState = {
        scrollTop: container ? container.scrollTop : 0,
        itemId,
        filterKey,
      };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
    },
    [storageKey, filterKey]
  );

  useEffect(() => {
    if (!isReady || restoredRef.current) return;

    const raw = sessionStorage.getItem(storageKey);
    if (!raw) {
      restoredRef.current = true;
      return;
    }

    if (navigationType !== "POP") {
      // Fresh visit (PUSH/REPLACE) -> clear old saved scroll and start at top
      sessionStorage.removeItem(storageKey);
      const container = getScrollContainer();
      if (container) container.scrollTop = 0;
      restoredRef.current = true;
      return;
    }

    let saved: SavedScrollState | null = null;
    try {
      saved = JSON.parse(raw) as SavedScrollState;
    } catch {
      sessionStorage.removeItem(storageKey);
      restoredRef.current = true;
      return;
    }

    if (!saved || saved.filterKey !== filterKey) {
      sessionStorage.removeItem(storageKey);
      restoredRef.current = true;
      return;
    }

    restoredRef.current = true;
    sessionStorage.removeItem(storageKey);

    let highlightTimer: number | undefined;
    let raf1 = 0;
    let raf2 = 0;

    // Wait two frames so all list cards have painted with accurate heights
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const container = getScrollContainer();
        const el = document.querySelector<HTMLElement>(
          `[data-scroll-item="${saved!.itemId}"]`
        );

        if (container) {
          container.scrollTo({ top: saved!.scrollTop, behavior: "instant" });
        }

        // If the card shifted (e.g. edited/re-sorted) and is outside viewport, center it
        if (el && container) {
          const cRect = container.getBoundingClientRect();
          const eRect = el.getBoundingClientRect();
          const outOfView = eRect.bottom < cRect.top + 80 || eRect.top > cRect.bottom - 80;
          if (outOfView) {
            el.scrollIntoView({ block: "center", behavior: "instant" });
          }
        } else if (el) {
          el.scrollIntoView({ block: "center", behavior: "instant" });
        }

        if (el) {
          setHighlightId(saved!.itemId);
          highlightTimer = window.setTimeout(() => {
            setHighlightId(null);
          }, 1400);
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (highlightTimer) window.clearTimeout(highlightTimer);
    };
  }, [isReady, navigationType, storageKey, filterKey]);

  return { highlightId, saveScrollPosition };
}
