import { useState } from "react";
import { AnimalCard } from "@/components/animal-card";
import { SpeciesToggle } from "@/components/species-toggle";
import type { MeatSpecies } from "@/lib/species";

export function App() {
  const [animal, setAnimal] = useState<MeatSpecies>("beef");
  return (
    <main className="flex min-h-screen flex-col gap-6 bg-bg px-10 pt-9 pb-12">
      <div className="flex justify-end">
        <SpeciesToggle value={animal} onChange={setAnimal} />
      </div>
      <AnimalCard key={animal} animal={animal} />
    </main>
  );
}
