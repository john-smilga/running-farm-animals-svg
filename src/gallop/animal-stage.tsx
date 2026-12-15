import { useMemo, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { MeatSpecies } from "@/lib/species";
import { ANIMAL_PICTURES } from "@/data/pictures";
import { AnimalDrawing, AnimalDust } from "@/gallop/animal-drawing";
import { rigOf } from "@/gallop/animal-rig";
import { useAnimalShow } from "@/gallop/use-animal-show";

const PICTURE_WIDTH: Readonly<Record<MeatSpecies, string>> = {
  beef: "max-w-3xl",
  pork: "max-w-[845px] mt-[max(0px,calc(min(100%,768px)*0.6-min(100%,845px)*0.54533))]",
};
const HIDDEN: CSSProperties = { visibility: "hidden" };
const HEAD_START_MS = 220;

export function AnimalStage({
  animal,
  play,
  skip,
  leaving,
  label,
  onStands,
}: {
  animal: MeatSpecies;
  play: boolean;
  skip: boolean;
  leaving: MeatSpecies | null;
  label?: string;
  onStands: () => void;
}) {
  const picture = ANIMAL_PICTURES[animal];
  const rig = useMemo(() => rigOf(picture, animal), [picture, animal]);
  const { box, drawing, dust } = useAnimalShow({ rig, animal, act: play ? "enter" : "stand", delay: leaving ? HEAD_START_MS : 0, skip, onDone: onStands });
  return (
    <div className="relative flow-root">
      {leaving && <LeavingAnimal animal={leaving} skip={skip} />}
      <div ref={box} className={cn("relative mx-auto", PICTURE_WIDTH[animal])} style={play ? HIDDEN : undefined}>
        <AnimalDrawing ref={drawing} picture={picture} rig={rig} label={label} />
        <AnimalDust ref={dust} picture={picture} />
      </div>
    </div>
  );
}

function LeavingAnimal({ animal, skip }: { animal: MeatSpecies; skip: boolean }) {
  const [gone, setGone] = useState(false);
  const picture = ANIMAL_PICTURES[animal];
  const rig = useMemo(() => rigOf(picture, animal), [picture, animal]);
  const { box, drawing, dust } = useAnimalShow({ rig, animal, act: "leave", skip, onDone: () => setGone(true) });
  if (gone) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
      <div ref={box} className={cn("relative mx-auto", PICTURE_WIDTH[animal])}>
        <AnimalDrawing ref={drawing} picture={picture} rig={rig} />
        <AnimalDust ref={dust} picture={picture} />
      </div>
    </div>
  );
}
