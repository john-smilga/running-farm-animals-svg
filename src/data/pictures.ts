import type { AnimalPicture } from "@/data/animal-picture";
import { BEEF_PICTURE } from "@/data/beef";
import { PORK_PICTURE } from "@/data/pork";
import type { MeatSpecies } from "@/lib/species";

export const ANIMAL_PICTURES: Readonly<Record<MeatSpecies, AnimalPicture>> = { beef: BEEF_PICTURE, pork: PORK_PICTURE };
