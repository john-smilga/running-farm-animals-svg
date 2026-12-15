import { turned, type LegTurns } from "@/gallop/leg-reach";
import { bendable, type Point } from "@/gallop/picture-legs";

export type HindSpec = { stifle: Point; hock: Point; fetlock: Point; front: readonly Point[]; back: readonly Point[] };
export type HindBones = { stifle: Point; hock: Point; skin: readonly Point[] };

const HIP_STEPS = 12;

export function hindSkin(root: Point, radius: number, { front, back }: HindSpec, run: readonly Point[]): Point[] {
  const hip = Array.from({ length: HIP_STEPS + 1 }, (_, i): Point => {
    const angle = (-Math.PI * i) / HIP_STEPS;
    return [root[0] + radius * Math.cos(angle), root[1] + radius * Math.sin(angle)];
  });
  return bendable([...front, ...run, ...back, ...hip]);
}

const STIFLE_SKIN = 20;
const HOCK_SKIN = 12;
const FETLOCK_SKIN = 12;

function under(y: number, joint: Point, skin: number): number {
  const t = Math.min(1, Math.max(0, (y - joint[1] + skin) / (2 * skin)));
  return t * t * (3 - 2 * t);
}

const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function bentLeg({ root, knee: fetlock }: { root: Point; knee: Point }, { stifle, hock, skin }: HindBones, turns: LegTurns): Point[] {
  const move = (p: Point, from: Point, to: Point, degrees: number): Point => {
    const [x, y] = turned(p, degrees, from);
    return [x + to[0] - from[0], y + to[1] - from[1]];
  };
  const stifleAt = move(stifle, root, root, turns.root);
  const hockAt = move(hock, stifle, stifleAt, turns.root + turns.elbow);
  const fetlockAt = move(fetlock, hock, hockAt, turns.root);
  return skin.map((p) => {
    const thigh = move(p, root, root, turns.root);
    const gaskin = move(p, stifle, stifleAt, turns.root + turns.elbow);
    const shin = move(p, hock, hockAt, turns.root);
    const hoof = move(p, fetlock, fetlockAt, turns.root + turns.knee);
    const upper = between(thigh, gaskin, under(p[1], stifle, STIFLE_SKIN));
    const lower = between(upper, shin, under(p[1], hock, HOCK_SKIN));
    return between(lower, hoof, under(p[1], fetlock, FETLOCK_SKIN));
  });
}
