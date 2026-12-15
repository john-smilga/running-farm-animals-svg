import { useEffect, useState, type RefObject } from "react";

export function useSkipIntro(card: RefObject<HTMLElement | null>): boolean {
  const [skipped, setSkipped] = useState(false);
  useEffect(() => {
    const el = card.current;
    if (skipped || !el) return;
    const skip = () => setSkipped(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    el.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", onKey);
    };
  }, [card, skipped]);
  return skipped;
}
