export type MeatSpecies = "beef" | "pork";

export const SPECIES: Readonly<Record<MeatSpecies, { label: string }>> = {
  beef: { label: "Beef" },
  pork: { label: "Pork" },
};
