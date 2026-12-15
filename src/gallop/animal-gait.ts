import type { Glide } from "@/gallop/leg-reach";
import type { MeatSpecies } from "@/lib/species";

export type AnimalGait = {
  runMs: number;
  brakeMs: number;
  longer: number;
  room: number;
  pauseMs: number;
  walkMs: number;
  stride: number;
  strideMs: number;
  glide: readonly [Glide, Glide];
  crouch: number;
  hop: number;
  step: readonly [number, number];
  fold: readonly [number, number];
  backStep: readonly [number, number];
  landings: readonly number[];
  aside: readonly number[];
  give: number;
  skid: number;
  lean: number;
  dip: number;
  arch: number;
  rock: number;
  sway: readonly [number, number];
  roll: number;
  along: number;
  stretch: number;
  sag: number;
  nod: number;
  headSwing: number;
  tailBack: number;
  tailSwing: number;
};

const COW: AnimalGait = {
  runMs: 1000,
  brakeMs: 320,
  longer: 0.15,
  room: 75,
  pauseMs: 290,
  walkMs: 1080,
  stride: 520,
  strideMs: 400,
  glide: [{ along: 38, down: 36 }, { along: 35, down: 34 }],
  crouch: 7,
  hop: 15,
  step: [36, 32],
  fold: [-70, -38],
  backStep: [13, 14],
  landings: [-150, -60, -130, -40],
  aside: [0, 30, 0, 0],
  give: 7,
  skid: 4,
  lean: 12,
  dip: 2.2,
  arch: 10,
  rock: 1.4,
  sway: [5, 3.5],
  roll: 2,
  along: 8,
  stretch: 0.018,
  sag: 8,
  nod: 8,
  headSwing: 7,
  tailBack: -34,
  tailSwing: 22,
};

const PIG: AnimalGait = {
  runMs: 880,
  brakeMs: 260,
  longer: 0.45,
  room: 55,
  pauseMs: 380,
  walkMs: 960,
  stride: 400,
  strideMs: 340,
  glide: [{ along: 38, down: 38 }, { along: 36, down: 36 }],
  crouch: 5,
  hop: 13,
  step: [46, 30],
  fold: [-50, 40],
  backStep: [9, 10],
  landings: [-130, -170, -50, 35],
  aside: [0, 0, 0, 0],
  give: 5,
  skid: 40,
  lean: 15,
  dip: 3,
  arch: 10,
  rock: 1.2,
  sway: [3, 2],
  roll: 0,
  along: 7,
  stretch: 0.032,
  sag: 6,
  nod: 6,
  headSwing: 9,
  tailBack: 5,
  tailSwing: 9,
};

export const ANIMAL_GAITS: Readonly<Record<MeatSpecies, AnimalGait>> = { beef: COW, pork: PIG };
