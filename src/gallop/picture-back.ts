import type { Point } from "@/gallop/picture-legs";
import { turned } from "@/gallop/leg-reach";

export type BodyPose = {
  drop: number;
  lean: number;
  tilt: number;
  arch: number;
  fore: number;
  rear: number;
  foreAhead: number;
  rearAhead: number;
  hips: number;
  shoulders: number;
  stretch: number;
  sag: number;
  swell: number;
};

export const LEVEL: BodyPose = { drop: 0, lean: 0, tilt: 0, arch: 0, fore: 0, rear: 0, foreAhead: 0, rearAhead: 0, hips: 0, shoulders: 0, stretch: 0, sag: 0, swell: 0 };

const MIDDLE = 350;
const HIPS: Point = [500, 190];
const BELLY = [262, 438] as const;
const CHEST = 130;
const BELLY_DEPTH = 110;

const SHOULDERS = 205;
const CROUP = 500;
const FELT = 95;
const near = (x: number, middle: number): number => Math.exp(-(((x - middle) / FELT) ** 2));

const ofBack = (x: number): number => {
  const [from, to] = [SHOULDERS - 15, CROUP + 10];
  return x <= from || x >= to ? 0 : Math.sin((Math.PI * (x - from)) / (to - from)) ** 2;
};

const SMALL_OF_BACK: Point = [420, 90];
const WITHERS_JOINT: Point = [310, 90];
const FADES = 110;

const partly = (t: number): number => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
const ofRump = (x: number): number => partly((x - SMALL_OF_BACK[0] + FADES / 2) / FADES);
const ofShoulders = (x: number): number => partly((WITHERS_JOINT[0] + FADES / 2 - x) / FADES);

export const turnAt = (x: number, { tilt, hips, shoulders }: BodyPose): number => tilt + hips * ofRump(x) + shoulders * ofShoulders(x);

export function bent([x, y]: Point, pose: BodyPose): Point {
  const { drop, lean, tilt, arch, swell, sag } = pose;
  const atFore = near(x, SHOULDERS);
  const atRear = near(x, CROUP);
  const px = MIDDLE + (x - MIDDLE) * (1 + pose.stretch) - pose.foreAhead * atFore - pose.rearAhead * atRear;
  let py = y - arch * ofBack(x) - pose.fore * atFore - pose.rear * atRear;
  const hang = swell + sag;
  if (hang !== 0 && x > BELLY[0] && x < BELLY[1] && y > CHEST) {
    const side = Math.sin((Math.PI * (x - BELLY[0])) / (BELLY[1] - BELLY[0])) ** 2;
    py += hang * side * Math.min(1, (y - CHEST) / BELLY_DEPTH);
  }
  let at: Point = [px, py];
  if (pose.hips !== 0) at = turned(at, pose.hips * ofRump(x), SMALL_OF_BACK);
  if (pose.shoulders !== 0) at = turned(at, pose.shoulders * ofShoulders(x), WITHERS_JOINT);
  const [tx, ty] = tilt === 0 ? at : turned(at, tilt, HIPS);
  return [tx - lean, ty + drop];
}

export type Pull = { at: Point; around: Point; degrees: number; reach: number; share: number; down?: number };

export function bentWithSkin(p: Point, pose: BodyPose, pulls: readonly Pull[]): Point {
  let [dx, dy] = [0, 0];
  for (const { at, around, degrees, reach, share, down = 0 } of pulls) {
    const felt = Math.exp(-(((p[0] - at[0]) ** 2 + (p[1] - at[1]) ** 2) / reach ** 2));
    const weight = share * felt;
    dy += down * felt;
    if (weight < 0.01) continue;
    const [x, y] = turned(p, degrees, around);
    dx += (x - p[0]) * weight;
    dy += (y - p[1]) * weight;
  }
  const [x, y] = bent(p, pose);
  return [x + dx, y + dy];
}
