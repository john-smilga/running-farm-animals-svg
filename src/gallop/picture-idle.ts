import type { AnimalRig } from "@/gallop/animal-rig";
import { breathOut, cloudsAt, stompDust, type Cloud } from "@/gallop/picture-air";
import type { MeatSpecies } from "@/lib/species";

type ActKind = "look" | "shake" | "ear" | "tail" | "stomp";
type Act = { at: number; kind: ActKind };

const ACT_MS: Readonly<Record<ActKind, number>> = { look: 2200, shake: 520, ear: 420, tail: 1300, stomp: 900 };

const ACTS: Readonly<Record<MeatSpecies, { every: number; acts: readonly Act[] }>> = {
  beef: {
    every: 27_000,
    acts: [
      { at: 3000, kind: "tail" },
      { at: 8600, kind: "look" },
      { at: 15_400, kind: "stomp" },
      { at: 21_000, kind: "tail" },
    ],
  },
  pork: {
    every: 25_000,
    acts: [
      { at: 2600, kind: "ear" },
      { at: 7800, kind: "tail" },
      { at: 13_800, kind: "stomp" },
      { at: 19_600, kind: "shake" },
    ],
  },
};

export const FIRST_BREATH_MS = 1500;
export const BREATH_EVERY_MS = 5600;
const SWELL_MS = 2100;
const SWELL = 3;

const LIFT_MS = 320;
const HOLD_MS = 140;
const DROP_MS = 70;
const HIT_MS = LIFT_MS + HOLD_MS + DROP_MS;
const STOMP_LEG = 0;
const STOMP_STEP: Readonly<Record<MeatSpecies, { ahead: number; up: number; fold: number }>> = {
  beef: { ahead: 40, up: 26, fold: -50 },
  pork: { ahead: 4, up: 22, fold: -70 },
};

export type IdleMoment = {
  head: number;
  ear: number;
  tail: number;
  swell: number;
  feet: { ahead: number; up: number; fold: number }[];
  clouds: Cloud[];
  still: boolean;
};

const hill = (part: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, part))) ** 2;
const smooth = (t: number): number => t * t * (3 - 2 * t);

export function stompLift(ms: number): number {
  if (ms <= 0 || ms >= HIT_MS) return 0;
  if (ms < LIFT_MS) return smooth(ms / LIFT_MS);
  if (ms < LIFT_MS + HOLD_MS) return 1;
  return 1 - ((ms - LIFT_MS - HOLD_MS) / DROP_MS) ** 2;
}

function play(kind: ActKind, animal: MeatSpecies, ms: number, rig: AnimalRig, moment: IdleMoment): void {
  const p = ms / ACT_MS[kind];
  if (p <= 0 || p >= 1) return;
  moment.still = false;
  const wave = (times: number) => Math.sin(2 * Math.PI * times * p) * hill(p);
  if (kind === "look") {
    moment.head += 7 * smooth(Math.min(1, p / 0.25)) * (1 - smooth(Math.min(1, Math.max(0, p - 0.7) / 0.3)));
  } else if (kind === "shake") {
    moment.head += 4 * wave(3);
    moment.ear += 14 * wave(3);
  } else if (kind === "ear") moment.ear += 20 * wave(2);
  else if (kind === "tail") moment.tail += (animal === "beef" ? 17 : 7) * wave(2);
  else {
    const lift = stompLift(ms);
    const { ahead, up, fold } = STOMP_STEP[animal];
    moment.feet[STOMP_LEG] = { ahead: ahead * lift, up: up * lift, fold: fold * lift };
    moment.head += 2.5 * lift - 4 * hill((ms - HIT_MS + 30) / 330);
    moment.clouds.push(...cloudsAt(stompDust(HIT_MS, rig.legs[STOMP_LEG].foot), ms, 0));
  }
}

export function idleAt(rig: AnimalRig, animal: MeatSpecies, standing: number): IdleMoment {
  const moment: IdleMoment = { head: 0, ear: 0, tail: 0, swell: 0, feet: rig.legs.map(() => ({ ahead: 0, up: 0, fold: 0 })), clouds: [], still: true };
  const { every, acts } = ACTS[animal];
  for (const act of acts) play(act.kind, animal, (standing % every) - act.at, rig, moment);
  if (standing >= FIRST_BREATH_MS) {
    const breath = (standing - FIRST_BREATH_MS) % BREATH_EVERY_MS;
    if (breath < SWELL_MS) {
      moment.still = false;
      moment.swell = SWELL * hill(breath / SWELL_MS);
      moment.clouds.push(...cloudsAt(breathOut(SWELL_MS * 0.45, rig.muzzle, 0.1), breath, 0));
    }
  }
  return moment;
}
