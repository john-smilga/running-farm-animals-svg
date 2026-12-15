import { cn } from "@/lib/utils";
import { SPECIES, type MeatSpecies } from "@/lib/species";

export function SpeciesToggle({ value, onChange }: { value: MeatSpecies; onChange: (animal: MeatSpecies) => void }) {
  return (
    <div role="tablist" className="inline-flex h-8 w-32 items-center gap-0.5 rounded-[9px] border border-stroke bg-surface p-0.5 *:flex-1">
      {(["beef", "pork"] as const).map((animal) => (
        <button
          key={animal}
          type="button"
          role="tab"
          aria-selected={animal === value}
          onClick={() => onChange(animal)}
          className={cn(
            "inline-flex h-[26px] cursor-pointer items-center justify-center rounded-md px-3 text-[13px] font-medium whitespace-nowrap tabular-nums transition-colors",
            animal === value ? "bg-brand text-white" : "text-body-muted hover:text-body",
          )}
        >
          {SPECIES[animal].label}
        </button>
      ))}
    </div>
  );
}
