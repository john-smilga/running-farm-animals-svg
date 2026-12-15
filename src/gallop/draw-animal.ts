import type { Cloud } from "@/gallop/picture-air";
import type { AnimalFrame } from "@/gallop/picture-frame";

export type Brush = {
  frame: (frame: AnimalFrame) => void;
  clouds: (clouds: readonly Cloud[]) => void;
};

const round = (n: number): string => n.toFixed(2);

export function brushFor(drawing: SVGSVGElement, dust: SVGSVGElement, legs: number): Brush {
  const one = (mark: string) => drawing.querySelector(`[data-${mark}]`);
  const each = (mark: string) => Array.from({ length: legs }, (_, i) => drawing.querySelector(`[data-${mark}="${i}"]`));
  const [hips, skins, elbows, knees] = [each("leg"), each("skin"), each("elbow"), each("knee")];
  const [torso, head, ear, tail, shadow] = [one("torso"), one("head"), one("ear"), one("tail"), one("shadow")];
  const [web, webBlur] = [one("web"), one("web-blur")];
  const front = [...dust.querySelectorAll("[data-cloud]")];
  const behind = [...drawing.querySelectorAll("[data-cloud]")];

  const fillPool = (pool: readonly Element[], clouds: readonly Cloud[]) => {
    pool.forEach((circle, i) => {
      const cloud = clouds[i];
      if (!cloud) {
        if (circle.getAttribute("r") !== "0") circle.setAttribute("r", "0");
        return;
      }
      circle.setAttribute("cx", round(cloud.x));
      circle.setAttribute("cy", round(cloud.y));
      circle.setAttribute("r", round(cloud.r));
      circle.setAttribute("opacity", round(cloud.opacity));
    });
  };

  return {
    frame(frame) {
      torso?.setAttribute("d", frame.torso);
      web?.setAttribute("visibility", frame.web > 0 ? "visible" : "hidden");
      webBlur?.setAttribute("stdDeviation", String(frame.web));
      frame.legs.forEach((leg, i) => {
        hips[i]?.setAttribute("transform", leg.hip);
        if (leg.skin) skins[i]?.setAttribute("d", leg.skin);
        elbows[i]?.setAttribute("transform", leg.elbow);
        knees[i]?.setAttribute("transform", leg.knee);
      });
      head?.setAttribute("transform", frame.head);
      ear?.setAttribute("transform", frame.ear);
      tail?.setAttribute("transform", frame.tail);
      shadow?.setAttribute("cx", String(frame.shadow.cx));
      shadow?.setAttribute("rx", String(frame.shadow.rx));
      shadow?.setAttribute("opacity", String(frame.shadow.opacity));
    },
    clouds(clouds) {
      fillPool(front, clouds.filter((c) => !c.behind));
      fillPool(behind, clouds.filter((c) => c.behind));
    },
  };
}
