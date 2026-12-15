import type { MeatSpecies } from "@/lib/species";
import type { LegSpec } from "@/gallop/picture-legs";

const BEEF_LEGS: readonly LegSpec[] = [
  { root: [222, 150], rootRadius: 38, elbow: [50, 116], knee: [64, 106], front: true, beat: 0 },
  { root: [222, 150], rootRadius: 38, elbow: [50, 116], knee: [64, 106], front: true, beat: 0.5, far: true },
  {
    root: [508, 150],
    rootRadius: 40,
    elbow: [140, 187],
    knee: [154, 179],
    front: false,
    beat: 0,
    far: true,
    hind: {
      stifle: [484, 206],
      hock: [506, 243],
      fetlock: [500, 301],
      front: [],
      back: [[519.3, 234.8], [517.5, 225.7], [516.8, 219.2], [516.5, 212.6], [516.8, 206.3], [518.2, 194.3]],
    },
  },
  {
    root: [520, 150],
    rootRadius: 36,
    elbow: [187, 240],
    knee: [196, 225],
    front: false,
    beat: 0.5,
    hind: {
      stifle: [511, 206],
      hock: [540, 243],
      fetlock: [543, 304],
      front: [[496.3, 203], [500.2, 215.6], [502.2, 221], [504.3, 224.7], [512.9, 234.6]],
      back: [],
    },
  },
];

const PORK_LEGS: readonly LegSpec[] = [
  { root: [205, 180], rootRadius: 30, elbow: [38, 70], knee: [42, 62], front: true, beat: 0.42, far: true },
  { root: [215, 180], rootRadius: 30, elbow: [70, 110], knee: [76, 98], front: true, beat: 0 },
  { root: [490, 200], rootRadius: 34, elbow: [140, 175], knee: [146, 168], front: false, beat: 0.58 },
  { root: [496, 205], rootRadius: 24, elbow: [175, 210], knee: [182, 203], front: false, beat: 0.92, far: true },
];

export const ANIMAL_LEGS: Readonly<Record<MeatSpecies, readonly LegSpec[]>> = { beef: BEEF_LEGS, pork: PORK_LEGS };
