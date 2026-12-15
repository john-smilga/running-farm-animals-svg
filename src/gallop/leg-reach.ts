import type { LegShape, Point } from "@/gallop/picture-legs";

export type LegTurns = { root: number; elbow: number; knee: number };

const DEG = 180 / Math.PI;

export const turned = ([x, y]: Point, degrees: number, [cx, cy]: Point): Point => {
  const c = Math.cos(degrees / DEG);
  const s = Math.sin(degrees / DEG);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};

const wrapped = (degrees: number): number => degrees - 360 * Math.round(degrees / 360);

const lengthOf = ([ax, ay]: Point, [bx, by]: Point): number => Math.hypot(bx - ax, by - ay);

type Bones = Pick<LegShape, "root" | "elbow" | "knee" | "foot" | "bones">;

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];

export function lengths({ root, elbow, bones }: Bones, foot: Point): readonly [Point, Point] {
  if (!bones) return [minus(elbow, root), minus(foot, elbow)];
  const [thigh, shin] = [minus(bones.stifle, root), minus(foot, bones.hock)];
  return [[thigh[0] + shin[0], thigh[1] + shin[1]], minus(bones.hock, bones.stifle)];
}

const JOINTED = 0.985;

export function legLength(leg: Bones): number {
  const [upper, lower] = lengths(leg, leg.foot);
  return (Math.hypot(...upper) + Math.hypot(...lower)) * (leg.bones ? JOINTED : 1);
}

export function legReach(leg: Bones, drop: number): number {
  const height = leg.foot[1] - leg.root[1] - drop;
  return Math.sqrt(Math.max(legLength(leg) ** 2 - height ** 2, 0));
}

const GLIDE_AT = 70;

export function glideTo(aside: number, { along, down }: Glide): Point {
  const share = aside / GLIDE_AT / Math.hypot(1, aside / GLIDE_AT);
  return [along * share, down * share ** 2];
}

export type Glide = { along: number; down: number };

export function glidingReach(leg: Bones, drop: number, glide: Glide, part: number): number {
  let reach = 2 * GLIDE_AT;
  for (let i = 0; i < 40; i++) {
    const [along, down] = glideTo(reach, glide);
    reach = legReach(leg, drop + down) * part + along;
  }
  return reach;
}

const SOFT = 0.12;
const SPARE = 0.01;

function softly(length: number, shortest: number, longest: number): number {
  const room = Math.min(SOFT * longest, (longest - shortest) / 3);
  const most = longest * (1 - SPARE);
  const least = shortest + longest * SPARE;
  if (length > most - room) return most - room * Math.exp(-(length - most + room) / room);
  if (length < least + room) return least + room * Math.exp(-(least + room - length) / room);
  return length;
}

export function reachFoot(leg: Bones, hip: Point, foot: Point, knee = 0, loose = 0): LegTurns {
  const folded = turned(leg.foot, knee, leg.knee);
  const [[ux, uy], [lx, ly]] = lengths(leg, folded);
  const upper = Math.hypot(ux, uy);
  const lower = Math.hypot(lx, ly);
  const asked = lengthOf(hip, foot);
  const exact = Math.min(Math.max(asked, Math.abs(upper - lower) + 1e-6), upper + lower - 1e-6);
  const far = loose > 0 ? exact + (softly(asked, Math.abs(upper - lower), upper + lower) - exact) * loose : exact;
  const toFoot = Math.atan2(foot[1] - hip[1], foot[0] - hip[0]);
  const bend = Math.acos(Math.min(1, Math.max(-1, (upper ** 2 + far ** 2 - lower ** 2) / (2 * upper * far))));
  const [[dx, dy], [ex, ey]] = lengths(leg, leg.foot);
  const side = Math.sign(dx * ey - dy * ex) || 1;
  const upperAngle = toFoot - side * bend;
  const joint: Point = [hip[0] + upper * Math.cos(upperAngle), hip[1] + upper * Math.sin(upperAngle)];
  const end: Point = [hip[0] + far * Math.cos(toFoot), hip[1] + far * Math.sin(toFoot)];
  const lowerAngle = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  const root = wrapped((upperAngle - Math.atan2(uy, ux)) * DEG);
  const restLower = Math.atan2(ly, lx);
  return { root, elbow: wrapped((lowerAngle - restLower) * DEG - root), knee };
}
