import type { AnimalRig } from "@/gallop/animal-rig";
import { glideTo, reachFoot, type Glide, type LegTurns } from "@/gallop/leg-reach";
import { bent, LEVEL, type BodyPose } from "@/gallop/picture-back";
import { dropToReach, placeAt, type Moves } from "@/gallop/picture-entrance";
import { footAt, type FootPlace } from "@/gallop/picture-steps";
import type { Point } from "@/gallop/picture-legs";
import type { MeatSpecies } from "@/lib/species";

export type AnimalPose = {
  shift: number;
  body: BodyPose;
  head: number;
  ear: number;
  tail: number;
  legs: readonly { hip: Point; turns: LegTurns }[];
  skin: number;
};

const part = (ms: number, from: number, length: number): number => Math.min(1, Math.max(0, (ms - from) / length));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const once = (ms: number, from: number, length: number): number => Math.sin(Math.PI * part(ms, from, length)) ** 2;

function stopSwing(moves: Moves, ms: number, late = 0, swingMs = 300): number {
  const t = ms - late;
  if (!(t > moves.brakeAt)) return 0;
  if (t < moves.stopAt) return smooth(part(t, moves.brakeAt, moves.stopAt - moves.brakeAt));
  const since = t - moves.stopAt;
  return Math.exp(-since / 130) * Math.cos((2 * Math.PI * since) / swingMs) * (1 - smooth(part(since, 500, 250)));
}

function inMotion(moves: Moves, ms: number): { run: number; walk: number } {
  const comes = moves.leaves ? smooth(part(ms, 0, 160)) : 1;
  const run = comes * (Number.isFinite(moves.stopAt) ? 1 - smooth(part(ms, moves.brakeAt, moves.stopAt - moves.brakeAt + 120)) : 1);
  const walk = Number.isFinite(moves.backAt) ? smooth(part(ms, moves.backAt, 120)) * (1 - smooth(part(ms, moves.endAt - 190, 190))) : 0;
  return { run, walk };
}

const GIVES_MS = 70;
function caught(moves: Moves, ms: number): number {
  const t = (ms - moves.caughtAt) / GIVES_MS;
  return t > 0 ? t * Math.exp(1 - t) * (1 - smooth(part(ms, moves.caughtAt + 500, 250))) : 0;
}

const LOOK_UP = 4.5;
function atTheEdge(animal: MeatSpecies, moves: Moves, ms: number): { head: number; ear: number } {
  if (!Number.isFinite(moves.stopAt)) return { head: 0, ear: 0 };
  if (animal === "beef") return { head: LOOK_UP * smooth(part(ms, moves.stopAt + 40, 250)) * (1 - smooth(part(ms, moves.endAt - 330, 300))), ear: 0 };
  const from = moves.stopAt + 80;
  const shake = once(ms, from, 300);
  return { head: 5 * shake * Math.sin((2 * Math.PI * (ms - from)) / 160), ear: 16 * shake * Math.sin((2 * Math.PI * (ms - from - 50)) / 160) };
}

function underLegs(rig: AnimalRig, feet: readonly FootPlace[], shift: number, front: boolean): { carried: number; flying: number; ahead: number; sway: number } {
  const pair = feet.filter((_, i) => rig.legs[i].front === front);
  const carried = Math.max(0, ...pair.map((f) => (f.stood > 0 ? Math.sin(Math.PI * f.stood) ** 2 : 0)));
  const flying = Math.min(...pair.map((f) => f.lift));
  const i = rig.legs.findIndex((leg) => leg.front === front && !leg.far);
  const aside = rig.legs[i].root[0] - (feet[i].x - shift);
  return { carried, flying, ahead: Math.max(-1, Math.min(1, aside / 60)), sway: feet[i].lift > 0 ? feet[i].lift : -(Math.sin(Math.PI * feet[i].stood) ** 2) };
}

const farSide = (body: BodyPose, sway: FarSway): BodyPose => ({ ...body, hips: body.hips - 2 * sway.hips, shoulders: body.shoulders - 2 * sway.shoulders });
type FarSway = { hips: number; shoulders: number };

const GIVE = 6;

function slid(leg: AnimalRig["legs"][number], at: Point, foot: FootPlace, moving: number): Point {
  if (leg.bones) return at;
  const down = at[1] - leg.root[1];
  const halfway = foot.lift > 0 ? foot.lift : Math.sin(Math.PI * Math.max(0, foot.stood)) ** 2;
  const standing = Math.min(down, dropToReach(leg, [at[0], leg.root[1]], foot.x, moving) + GIVE * halfway);
  return [at[0], leg.root[1] + down + (standing - down) * foot.carries];
}

function overFeet(rig: AnimalRig, body: BodyPose, sway: FarSway, feet: readonly FootPlace[], step: readonly [number, number], fold: readonly [number, number], glide: readonly [Glide, Glide], moving: number) {
  const hipOf = (leg: AnimalRig["legs"][number], under: BodyPose, foot: FootPlace): Point => {
    const [x, y] = bent(leg.root, leg.far ? farSide(under, sway) : under);
    const [along, down] = glideTo(foot.x - x, leg.front ? glide[0] : glide[1]);
    return [x + moving * along, y + moving * down];
  };
  const needed = rig.legs.map((leg, i) => feet[i].carries * dropToReach(leg, hipOf(leg, body, feet[i]), feet[i].x, moving));
  const low: BodyPose = { ...body, drop: body.drop + Math.max(0, ...needed) };
  const legs = rig.legs.map((leg, i) => {
    const hip = slid(leg, hipOf(leg, low, feet[i]), feet[i], moving);
    const { x, lift, carries } = feet[i];
    return { hip, turns: reachFoot(leg, hip, [x, leg.foot[1] - (leg.front ? step[0] : step[1]) * lift], (leg.front ? fold[0] : fold[1]) * lift, 1 - carries) };
  });
  return { body: low, legs };
}

const WALK_RISE = 2;
const WALK_CROUCH = 0.5;
const WALK_FOLD = 0.5;
const WALK_ARCH = 0.25;

const BACK_UP = 0.5;

export function movingPose(rig: AnimalRig, animal: MeatSpecies, moves: Moves, ms: number): AnimalPose {
  const { gait } = moves;
  const { shift, stride } = placeAt(moves, ms);
  const { run, walk } = inMotion(moves, ms);
  const feet = moves.steps.map((stances) => footAt(stances, ms));
  const turn = 2 * Math.PI * stride;
  const stop = stopSwing(moves, ms);
  const fore = underLegs(rig, feet, shift, true);
  const rear = underLegs(rig, feet, shift, false);
  const moving = run + 0.45 * walk;
  const rise = ({ carried, flying }: { carried: number; flying: number }) => gait.roll * (0.7 * flying - carried) * run + WALK_RISE * carried * walk;
  const swaying = run + 0.7 * walk;
  const sway = { hips: -gait.sway[0] * rear.sway * swaying, shoulders: gait.sway[1] * fore.sway * swaying };
  const low = moves.leaves ? run : Math.max(1 - smooth(part(ms, moves.stopAt + 80, 180)), walk * WALK_CROUCH);
  const edge = atTheEdge(animal, moves, ms);
  const skin = moves.leaves ? smooth(part(ms, 0, 120)) : 1 - smooth(part(ms, moves.endAt - 170, 150));
  const set = overFeet(
    rig,
    {
      drop: gait.crouch * low + gait.hop * Math.cos(2 * turn - 2 * Math.PI * moves.stands) * run,
      lean: gait.lean * stop,
      tilt: gait.rock * Math.sin(turn + 0.6) * run - gait.dip * stop + 0.4 * Math.sin(2 * turn) * walk,
      arch: gait.arch * (Math.cos(turn) + BACK_UP) * run - WALK_ARCH * gait.arch * Math.cos(2 * turn) * walk + 0.35 * gait.arch * stop,
      fore: rise(fore) - gait.give * caught(moves, ms),
      rear: rise(rear),
      foreAhead: gait.along * fore.ahead * moving,
      rearAhead: gait.along * rear.ahead * moving,
      hips: sway.hips + 3 * stop,
      shoulders: sway.shoulders,
      stretch: -gait.stretch * Math.cos(turn) * run - 0.6 * gait.stretch * stop,
      sag: gait.sag * Math.sin(2 * turn - 1.2) * moving + gait.sag * stopSwing(moves, ms, 70, 260),
      swell: 0,
    },
    sway,
    feet.map((f) => ({ ...f, x: f.x - shift })),
    ms >= moves.backAt ? gait.backStep : gait.step,
    ms >= moves.backAt ? [gait.fold[0] * WALK_FOLD, gait.fold[1] * WALK_FOLD] : gait.fold,
    gait.glide,
    skin,
  );
  return {
    shift,
    ...set,
    head: gait.nod * Math.sin(turn - 0.7) * run + 2.5 * Math.sin(2 * turn - 0.6) * walk - gait.headSwing * stopSwing(moves, ms, 45, 340) + edge.head,
    ear: 9 * run + 8 * Math.sin(2 * turn) * run - 16 * stopSwing(moves, ms, 80, 240) + edge.ear,
    tail: (gait.tailBack + 6 * Math.sin(2 * turn - 1)) * run + gait.tailSwing * stopSwing(moves, ms, 90, 380) + 3 * Math.sin(2 * turn) * walk,
    skin,
  };
}

export function standingPose(rig: AnimalRig, idle: { head: number; ear: number; tail: number; swell: number; feet: readonly { ahead: number; up: number; fold: number }[] }): AnimalPose {
  const body: BodyPose = { ...LEVEL, swell: idle.swell };
  return {
    shift: 0,
    body,
    head: idle.head,
    ear: idle.ear,
    tail: idle.tail,
    legs: rig.legs.map((leg, i) => {
      const { ahead, up, fold } = idle.feet[i] ?? { ahead: 0, up: 0, fold: 0 };
      return { hip: leg.root, turns: ahead === 0 && up === 0 ? { root: 0, elbow: 0, knee: 0 } : reachFoot(leg, leg.root, [leg.foot[0] - ahead, leg.foot[1] - up], fold) };
    }),
    skin: 0,
  };
}
