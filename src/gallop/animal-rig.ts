import type { AnimalPicture } from "@/data/animal-picture";
import type { MeatSpecies } from "@/lib/species";
import { ANIMAL_LEGS } from "@/gallop/animal-legs";
import { bendable, furthest, middle, outlinePoints, pathOf, roundTop, splitLegs, type LegShape, type Point } from "@/gallop/picture-legs";

type PartSpec = { from: number; to: number; pivot?: Point };
type PartSpecs = { head: PartSpec; ear?: PartSpec; tail: PartSpec };

const PARTS: Readonly<Record<MeatSpecies, PartSpecs>> = {
  beef: { head: { from: 364, to: 30 }, tail: { from: 245, to: 328 } },
  pork: { head: { from: 326, to: 28 }, ear: { from: 334, to: 359 }, tail: { from: 235, to: 266, pivot: [515, 117] } },
};

export type PartShape = { d: string; pivot: Point };

export type AnimalRig = {
  torso: readonly Point[];
  legs: readonly LegShape[];
  head: PartShape;
  ear?: PartShape;
  tail: PartShape;
  muzzle: Point;
  ground: number;
  middle: number;
  legsShow: number;
};

const within = (i: number, { from, to }: PartSpec): boolean => (from <= to ? i > from && i < to : i > from || i < to);

function cutPart(points: readonly Point[], spec: PartSpec, without?: PartSpec): PartShape {
  const run: Point[] = [];
  for (let n = 0, i = spec.from; n < points.length; n++, i = (i + 1) % points.length) {
    if (!without || !within(i, without)) run.push(points[i]);
    if (i === spec.to) break;
  }
  const first = run[0];
  const last = run[run.length - 1];
  return { d: pathOf([...run, ...roundTop(first, last, furthest(run))]), pivot: spec.pivot ?? middle(first, last) };
}

const MUZZLE_DEPTH = 4;
const NOSTRIL = 0.65;

export function muzzleOf(points: readonly Point[]): Point {
  const front = Math.min(...points.map(([x]) => x));
  const heights = points.filter(([x]) => x - front <= MUZZLE_DEPTH).map(([, y]) => y);
  const top = Math.min(...heights);
  return [front, top + (Math.max(...heights) - top) * NOSTRIL];
}

const HOOF = 35;
function middleOfHooves(points: readonly Point[]): number {
  const ground = Math.max(...points.map(([, y]) => y));
  const hooves = points.filter(([, y]) => y > ground - HOOF).map(([x]) => x);
  return (Math.min(...hooves) + Math.max(...hooves)) / 2;
}

export function rigOf(picture: AnimalPicture, animal: MeatSpecies): AnimalRig {
  const points = outlinePoints(picture.body);
  const { head, ear, tail } = PARTS[animal];
  const { torso, legs } = splitLegs(picture.body, ANIMAL_LEGS[animal]);
  const gone = new Set(points.filter((_, i) => within(i, head) || within(i, tail)).map(String));
  return {
    torso: bendable(outlinePoints(torso).filter((p) => !gone.has(String(p)))),
    legs,
    head: cutPart(points, head, ear),
    ear: ear && cutPart(points, ear),
    tail: cutPart(points, tail),
    muzzle: muzzleOf(points),
    ground: Math.max(...legs.map((leg) => leg.foot[1])),
    middle: middleOfHooves(points),
    legsShow: Math.min(...legs.map((leg) => leg.foot[1] - leg.elbow[1])),
  };
}
