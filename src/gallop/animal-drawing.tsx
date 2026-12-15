import { useId, type Ref } from "react";
import type { AnimalPicture } from "@/data/animal-picture";
import type { AnimalRig } from "@/gallop/animal-rig";
import { AnimalSkin } from "@/gallop/animal-skin";
import { pathOf } from "@/gallop/picture-legs";

const DUST_CLOUDS = 48;
const BREATH_CLOUDS = 16;

export function AnimalDrawing({ ref, picture, rig, label }: { ref?: Ref<SVGSVGElement>; picture: AnimalPicture; rig: AnimalRig; label?: string }) {
  const shade = useId();
  const body = useId();
  const legId = (leg: number) => `${body}-${leg}`;
  return (
    <svg
      ref={ref}
      viewBox={picture.viewBox}
      className="w-full overflow-visible"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <defs>
        <radialGradient id={shade} className="text-overlay-scrim">
          <stop offset="0" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse data-shadow cy={rig.ground} ry={11} fill={`url(#${shade})`} />
      <CloudPool count={BREATH_CLOUDS} />
      <g className="fill-border-strong">
        <AnimalSkin rig={rig} bodyId={body} legId={legId} />
        {rig.legs.map((leg, i) => (
          <g key={i} id={legId(i)} data-leg={i}>
            <path d={leg.thigh} data-skin={leg.bones ? i : undefined} />
            {!leg.bones && (
              <g data-elbow={i}>
                <path d={leg.upper} />
                <path d={leg.lower} data-knee={i} />
              </g>
            )}
          </g>
        ))}
        <path id={body} data-torso d={pathOf(rig.torso)} />
        <g data-head>
          <path d={rig.head.d} />
          {rig.ear && <path d={rig.ear.d} data-ear />}
        </g>
        <g data-tail>
          <path d={rig.tail.d} />
          {picture.cutouts?.map((d) => <path key={d} d={d} className="fill-surface" />)}
        </g>
      </g>
    </svg>
  );
}

export function AnimalDust({ ref, picture }: { ref?: Ref<SVGSVGElement>; picture: AnimalPicture }) {
  return (
    <svg ref={ref} viewBox={picture.viewBox} className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" aria-hidden>
      <CloudPool count={DUST_CLOUDS} />
    </svg>
  );
}

function CloudPool({ count }: { count: number }) {
  const soft = useId();
  return (
    <>
      <defs>
        <radialGradient id={soft} className="text-body-faint">
          <stop offset="0.15" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill={`url(#${soft})`}>
        {Array.from({ length: count }, (_, i) => (
          <circle key={i} data-cloud r={0} />
        ))}
      </g>
    </>
  );
}
