import { ANIMAL_GAITS, type AnimalGait } from "@/gallop/animal-gait";
import type { AnimalRig } from "@/gallop/animal-rig";
import { glidingReach, legLength } from "@/gallop/leg-reach";
import { goneAt, joinSteps, planSteps, planWalk, travelAt, type Stance, type StepFoot, type Travel } from "@/gallop/picture-steps";
import type { MeatSpecies } from "@/lib/species";

export const CANVAS = 600;

export type Moves = {
  gait: AnimalGait;
  ways: readonly Travel[];
  strides: readonly number[];
  stands: number;
  phases: readonly number[];
  steps: readonly Stance[][];
  brakeAt: number;
  stopAt: number;
  backAt: number;
  caughtAt: number;
  endAt: number;
  leaves: boolean;
};

const braking = (brake: number) => (t: number): number => {
  const speed = 1 / (1 - brake / 2);
  if (t <= 1 - brake) return speed * t;
  const b = t - (1 - brake);
  return speed * (1 - brake) + speed * (b - (b * b) / (2 * brake));
};
const softly = (t: number): number => t * t * (3 - 2 * t);
const setOff = (start: number) => (t: number): number => braking(start)(1) - braking(start)(1 - t);

const TUNED_CARD = 1000;
const SWING_OUT_MS = 890;
const NO_WALK = 8;
const ONE_STEP = 80;
const ONE_STEP_TIME = 0.6;
const WALK_STRIDE = 125;
const MORE_STRIDE_TIME = 0.5;
const STRAIGHTEST = 0.98;
const REACH_USED = 0.95;

const HIND_FIRST = 0.1;
const walkBeat = ({ front, far }: AnimalRig["legs"][number]): number => (front ? (far ? 0.5 : 0) + HIND_FIRST : far ? 0 : 0.5);

const stepFeet = (rig: AnimalRig, { crouch, hop, glide }: AnimalGait, walking: boolean): StepFoot[] =>
  rig.legs.map((leg) => ({ home: leg.foot[0], hip: leg.root[0], reach: glidingReach(leg, walking ? crouch : crouch - hop, leg.front ? glide[0] : glide[1], REACH_USED), beat: walking ? walkBeat(leg) : leg.beat }));

const carryOf = (feet: readonly StepFoot[], stride: number, most: number): number => Math.min(stride * most, 2 * Math.min(...feet.map((f) => f.reach)));
const lastLanding = (stances: readonly Stance[]): number => stances[stances.length - 1].from;

export function planEntrance(rig: AnimalRig, animal: MeatSpecies, card: number): Moves {
  const gait = ANIMAL_GAITS[animal];
  const toEdge = Math.max(card - CANVAS, 0) / 2;
  const aside = toEdge - Math.min(gait.room, toEdge / 2);
  const walks = aside > NO_WALK;
  const stopX = walks ? -aside : 0;
  const runMs = gait.runMs * Math.min(1 + gait.longer, Math.max(1, (card / TUNED_CARD) ** 0.8));
  const run: Travel = { t0: 0, t1: runMs, from: (card + CANVAS) / 2, to: stopX, ease: braking(gait.brakeMs / runMs) };
  const speed = (run.from - run.to) / (runMs - gait.brakeMs / 2);
  const stride = Math.max(gait.stride, speed * gait.strideMs);
  const feet = stepFeet(rig, gait, false);
  const landings = rig.legs.map((leg, i) => ({ at: runMs + gait.landings[i], aside: walks ? gait.aside[i] : 0, skid: leg.front ? gait.skid : 0 }));
  const carry = carryOf(feet, stride, 0.5);
  const catching = rig.legs.findIndex((leg) => leg.front && !leg.far);
  const phase = (goneAt(run, landings[catching].at) - feet[catching].beat * stride) % stride;
  const runSteps = planSteps(feet, run, { stride, carry, phase, standsFirst: false, landings });
  const backAt = Math.max(runMs + gait.pauseMs, ...runSteps.map((stances) => lastLanding(stances) + 60));
  const strides = aside > ONE_STEP ? Math.max(2, Math.ceil(aside / WALK_STRIDE)) : 1;
  const walkMs = gait.walkMs * (strides === 1 ? ONE_STEP_TIME : 1 + (strides - 2) * MORE_STRIDE_TIME);
  const walk: Travel = { t0: backAt, t1: backAt + walkMs, from: stopX, to: 0, ease: softly };
  const starts = runSteps.map((stances) => stances[stances.length - 1].x);
  return {
    gait,
    ways: walks ? [run, walk] : [run],
    strides: [stride, aside / strides],
    stands: carry / stride,
    phases: [phase, 0],
    steps: walks ? joinSteps(runSteps, planWalk(stepFeet(rig, gait, true), starts, walk, strides)) : runSteps,
    brakeAt: runMs - gait.brakeMs,
    stopAt: runMs,
    backAt: walks ? backAt : Infinity,
    caughtAt: lastLanding(runSteps[catching]),
    endAt: Math.max((walks ? walk.t1 : backAt) + 60, runMs + SWING_OUT_MS),
    leaves: false,
  };
}

const SET_OFF = 0.4;

export function planExit(rig: AnimalRig, animal: MeatSpecies, card: number): Moves {
  const gait = ANIMAL_GAITS[animal];
  const ms = 700 * Math.min(1.35, Math.max(1, (card / TUNED_CARD) ** 0.65));
  const away = (card + CANVAS) / 2;
  const speed = away / (ms * (1 - SET_OFF / 2));
  const stride = Math.max(gait.stride, speed * gait.strideMs);
  const allMs = ms + stride / speed;
  const out: Travel = { t0: 0, t1: allMs, from: 0, to: -(away + stride), ease: setOff((SET_OFF * ms) / allMs) };
  const feet = stepFeet(rig, gait, false);
  const carry = carryOf(feet, stride, 0.5);
  return {
    gait,
    ways: [out],
    strides: [stride],
    stands: carry / stride,
    phases: [0],
    steps: planSteps(feet, out, { stride, carry, standsFirst: true }),
    brakeAt: Infinity,
    stopAt: Infinity,
    backAt: Infinity,
    caughtAt: Infinity,
    endAt: ms,
    leaves: true,
  };
}

export function placeAt(moves: Moves, ms: number): { shift: number; stride: number } {
  const i = Math.max(0, moves.ways.findLastIndex((way) => ms >= way.t0));
  const way = moves.ways[i];
  const shift = travelAt(way, ms);
  return { shift, stride: (Math.abs(shift - way.from) - moves.phases[i]) / moves.strides[i] };
}

export function dropToReach(leg: AnimalRig["legs"][number], hip: readonly [number, number], footX: number, moving: number): number {
  const bends = legLength(leg) * STRAIGHTEST;
  const drawn = Math.max(bends, Math.hypot(leg.foot[0] - leg.root[0], leg.foot[1] - leg.root[1]));
  const most = drawn + (bends - drawn) * moving;
  const aside = Math.min(Math.abs(footX - hip[0]), most * 0.9);
  return Math.max(0, leg.foot[1] - Math.sqrt(most * most - aside * aside) - hip[1]);
}
