import type { AnimalRig } from "@/gallop/animal-rig";
import { placeAt, type Moves } from "@/gallop/picture-entrance";
import type { Point } from "@/gallop/picture-legs";

export type Puff = {
  at: number;
  x: number;
  y: number;
  drift: number;
  rise: number;
  size: number;
  ms: number;
  dark: number;
  behind?: boolean;
};

export type Cloud = { x: number; y: number; r: number; opacity: number; behind: boolean };

const START_SIZE = 5;
const easeOut = (t: number): number => 1 - (1 - t) ** 3;

export function cloudsAt(puffs: readonly Puff[], ms: number, shift: number): Cloud[] {
  const clouds: Cloud[] = [];
  for (const p of puffs) {
    const age = (ms - p.at) / p.ms;
    if (age <= 0 || age >= 1) continue;
    const out = easeOut(age);
    clouds.push({
      x: p.x + p.drift * out - shift,
      y: p.y - p.rise * out,
      r: START_SIZE + (p.size - START_SIZE) * out,
      opacity: p.dark * Math.min(1, age / 0.1) * (1 - age) ** 1.4,
      behind: p.behind ?? false,
    });
  }
  return clouds;
}

export const airEnds = (puffs: readonly Puff[]): number => Math.max(0, ...puffs.map((p) => p.at + p.ms));

export function breathOut(at: number, [x, y]: Point, strength: number, carried = 0): Puff[] {
  const ms = 520 + 700 * (1 - strength);
  const one = (delay: number, ahead: number, sink: number, size: number): Puff => ({
    at: at + delay,
    x: x - 3,
    y,
    drift: carried - ahead * (0.6 + 0.4 * strength),
    rise: -sink,
    size: size * (0.7 + 0.3 * strength),
    ms,
    dark: 0.25 + 0.4 * strength,
    behind: true,
  });
  return [one(0, 52, 12, 22), one(40, 34, 22, 17), one(80, 66, 4, 15)];
}

export function stompDust(at: number, [x, y]: Point): Puff[] {
  return [
    { at, x, y, drift: -34, rise: 8, size: 22, ms: 620, dark: 0.48 },
    { at: at + 20, x, y, drift: 28, rise: 10, size: 19, ms: 620, dark: 0.44 },
    { at: at + 60, x, y, drift: -12, rise: 22, size: 16, ms: 620, dark: 0.4 },
  ];
}

const BIG_SKID = 30;
const SMALL_SKID = 10;

export function movingPuffs(rig: AnimalRig, moves: Moves): Puff[] {
  const puffs: Puff[] = [];
  moves.steps.forEach((stances, i) => {
    const y = rig.legs[i].foot[1] - 2;
    for (const s of stances) {
      if (!Number.isFinite(s.from) || s.from < 0) continue;
      if (s.slideFrom !== undefined) {
        const big = s.slideFrom - s.x > BIG_SKID ? 1.25 : 1;
        const small = s.slideFrom - s.x < SMALL_SKID;
        const puffsOfIt = small ? 2 : 5;
        for (let n = 0; n < puffsOfIt; n++) {
          const done = n / puffsOfIt;
          const x = s.x + (s.slideFrom - s.x) * (1 - done) ** 2;
          puffs.push({ at: s.from + done * (s.slideMs ?? 0), x, y, drift: n % 2 === 0 ? -62 + 8 * n : 26, rise: 12 + 7 * n, size: small ? 22 - 4 * n : (40 - 3 * n) * big, ms: 760, dark: 0.48 });
        }
      } else if (s.from < moves.stopAt) {
        puffs.push({ at: s.from + 20, x: s.x, y, drift: 34, rise: 12, size: 24, ms: 520, dark: 0.42 });
      } else {
        puffs.push({ at: s.from, x: s.x, y, drift: -18, rise: 7, size: 15, ms: 460, dark: 0.36 });
      }
    }
  });
  const muzzleAt = (ms: number): Point => [rig.muzzle[0] + placeAt(moves, ms).shift, rig.muzzle[1] + 6];
  const runEnds = Math.min(moves.brakeAt, moves.endAt);
  for (let ms = 120; ms < runEnds; ms += 240) {
    const speed = placeAt(moves, ms + 10).shift - placeAt(moves, ms).shift;
    puffs.push(...breathOut(ms, muzzleAt(ms), 0.7, speed * 14));
  }
  if (Number.isFinite(moves.stopAt)) for (const ms of [moves.stopAt - 20, moves.stopAt + 240]) puffs.push(...breathOut(ms, muzzleAt(ms), 1));
  return puffs;
}
