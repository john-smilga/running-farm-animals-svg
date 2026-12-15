import { useId } from "react";
import type { AnimalRig } from "@/gallop/animal-rig";

const DOWN_THE_LEG = 0.5;

export function AnimalSkin({ rig, bodyId, legId }: { rig: AnimalRig; bodyId: string; legId: (leg: number) => string }) {
  const id = useId();
  return (
    <>
      <defs>
        <filter id={id} filterUnits="userSpaceOnUse" x="-40" y={rig.ground * 0.25} width="700" height={rig.ground} colorInterpolationFilters="sRGB">
          <feGaussianBlur data-web-blur stdDeviation="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="20" intercept="-9.5" />
          </feComponentTransfer>
        </filter>
        {rig.legs.map((leg, i) => (
          <linearGradient key={i} id={`${id}-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={leg.elbow[1]} x2="0" y2={leg.elbow[1] + DOWN_THE_LEG * rig.legsShow} className="text-border-strong">
            <stop offset="0" stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      <g data-web filter={`url(#${id})`} visibility="hidden">
        <use href={`#${bodyId}`} />
        {rig.legs.map((_, i) => (
          <use key={i} href={`#${legId(i)}`} fill={`url(#${id}-${i})`} />
        ))}
      </g>
    </>
  );
}
