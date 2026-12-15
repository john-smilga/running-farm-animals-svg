import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { MeatSpecies } from "@/lib/species";
import type { AnimalRig } from "@/gallop/animal-rig";
import { brushFor } from "@/gallop/draw-animal";
import { airEnds, cloudsAt, movingPuffs } from "@/gallop/picture-air";
import { CANVAS, planEntrance, planExit } from "@/gallop/picture-entrance";
import { frameOf } from "@/gallop/picture-frame";
import { idleAt } from "@/gallop/picture-idle";
import { movingPose, standingPose } from "@/gallop/picture-pose";

const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const slower = (): number => (import.meta.env.DEV ? Math.max(1, Number(new URLSearchParams(window.location.search).get("slow")) || 1) : 1);

const LOOK_DEG = 6;
const LOOK_MS = 160;
const RESIZED_PX = 2;

export type AnimalShow = {
  box: RefObject<HTMLDivElement | null>;
  drawing: RefObject<SVGSVGElement | null>;
  dust: RefObject<SVGSVGElement | null>;
};

type ShowOptions = {
  rig: AnimalRig;
  animal: MeatSpecies;
  act: "enter" | "leave" | "stand";
  delay?: number;
  skip?: boolean;
  onDone: () => void;
};

export function useAnimalShow({ rig, animal, act, delay = 0, skip = false, onDone }: ShowOptions): AnimalShow {
  const box = useRef<HTMLDivElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const dust = useRef<SVGSVGElement>(null);
  const skipped = useRef(skip);
  const done = useRef(onDone);
  useEffect(() => {
    skipped.current = skip;
    done.current = onDone;
  }, [skip, onDone]);

  useLayoutEffect(() => {
    const [boxEl, drawingEl, dustEl] = [box.current, drawing.current, dust.current];
    const cardEl = boxEl?.closest<HTMLElement>("[data-slot=card]");
    if (!boxEl || !drawingEl || !dustEl || !cardEl) return;
    const brush = brushFor(drawingEl, dustEl, rig.legs.length);
    const still = frameOf(rig, standingPose(rig, idleAt(rig, animal, 0)));
    const unit = boxEl.offsetWidth / CANVAS;
    const width = cardEl.clientWidth;
    const calm = reducedMotion() || unit === 0;
    const moves = act === "stand" || calm ? null : act === "enter" ? planEntrance(rig, animal, width / unit) : planExit(rig, animal, width / unit);
    const puffs = moves ? movingPuffs(rig, moves) : [];
    const lastPuff = airEnds(puffs);

    const place = (shift: number) => {
      boxEl.style.transform = shift === 0 ? "" : `translateX(${(shift * unit).toFixed(2)}px)`;
    };
    const drawMoving = (ms: number) => {
      if (!moves) return;
      const pose = movingPose(rig, animal, moves, ms);
      place(pose.shift);
      brush.frame(frameOf(rig, pose));
      brush.clouds(cloudsAt(puffs, ms, pose.shift));
    };
    brush.frame(still);
    if (moves) drawMoving(0);
    else place(0);
    boxEl.style.visibility = "";

    let frame = 0;
    const slow = slower();
    const started = performance.now() + delay * slow;
    let stoodAt = moves ? Infinity : performance.now();
    let resized = false;
    let wasStill = true;
    let look = 0;
    let lookTo = 0;
    let before = started;

    const tick = (now: number) => {
      const ms = (now - started) / slow;
      const passed = Math.max(0, now - before);
      before = now;
      if (moves && stoodAt === Infinity) {
        if (ms < moves.endAt && !skipped.current && !resized) {
          drawMoving(Math.max(0, ms));
          frame = requestAnimationFrame(tick);
          return;
        }
        stoodAt = now;
        done.current();
        if (moves.leaves) return;
        place(0);
        wasStill = false;
      }
      const idle = idleAt(rig, animal, now - stoodAt);
      look += (lookTo - look) * (1 - Math.exp(-passed / LOOK_MS));
      if (Math.abs(lookTo - look) < 0.02) look = lookTo;
      const dusty = !skipped.current && !resized && ms < lastPuff;
      const nowStill = idle.still && look === lookTo && !dusty;
      if (!nowStill || !wasStill) {
        brush.frame(frameOf(rig, standingPose(rig, { ...idle, head: idle.head + look })));
        brush.clouds(dusty ? [...idle.clouds, ...cloudsAt(puffs, ms, 0)] : idle.clouds);
      }
      wasStill = nowStill;
      frame = requestAnimationFrame(tick);
    };

    const onPointer = (e: PointerEvent) => {
      const at = drawingEl.getBoundingClientRect();
      const scale = at.width / CANVAS;
      const down = e.clientY - (at.top + rig.head.pivot[1] * scale);
      lookTo = -LOOK_DEG * Math.max(-1, Math.min(1, down / (160 * scale)));
    };
    const onPointerOut = () => {
      lookTo = 0;
    };
    const watch = new ResizeObserver(() => {
      if (Math.abs(cardEl.clientWidth - width) > RESIZED_PX) resized = true;
    });

    frame = requestAnimationFrame(calm ? () => done.current() : tick);
    if (!calm && act !== "leave") {
      cardEl.addEventListener("pointermove", onPointer);
      cardEl.addEventListener("pointerleave", onPointerOut);
    }
    watch.observe(cardEl);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      cardEl.removeEventListener("pointermove", onPointer);
      cardEl.removeEventListener("pointerleave", onPointerOut);
    };
  }, [rig, animal]);

  return { box, drawing, dust };
}
