import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/card";
import { AnimalStage } from "@/gallop/animal-stage";
import { useSkipIntro } from "@/gallop/use-skip-intro";
import { SPECIES, type MeatSpecies } from "@/lib/species";

let introPlayed: MeatSpecies | null = null;
const introPlayedFor = (): MeatSpecies | null => introPlayed;
const markIntroPlayed = (animal: MeatSpecies): void => {
  introPlayed = animal;
};

let onScreen: MeatSpecies | null = null;
const standingNow = (): MeatSpecies | null => onScreen;
const setStandingNow = (animal: MeatSpecies | null): void => {
  onScreen = animal;
};

export function AnimalCard({ animal }: { animal: MeatSpecies }) {
  const [{ intro, leaving }] = useState(() => ({ intro: introPlayedFor() !== animal, leaving: standingNow() === animal ? null : standingNow() }));
  const [stands, setStands] = useState(!intro);
  const card = useRef<HTMLDivElement>(null);
  const skipped = useSkipIntro(card);
  useEffect(() => {
    if (stands) markIntroPlayed(animal);
  }, [stands, animal]);
  useEffect(() => {
    if (!stands) return;
    setStandingNow(animal);
    return () => setStandingNow(null);
  }, [stands, animal]);

  return (
    <Card ref={card} className="gap-3 overflow-x-clip py-5">
      <CardContent className="px-5">
        <AnimalStage
          animal={animal}
          play={intro}
          skip={skipped}
          leaving={leaving}
          label={SPECIES[animal].label}
          onStands={() => setStands(true)}
        />
      </CardContent>
    </Card>
  );
}
