import { hindSkin, type HindBones, type HindSpec } from "@/gallop/hind-leg";

export type Point = readonly [number, number];

export type LegSpec = {
  root: Point;
  rootRadius: number;
  elbow: readonly [number, number];
  knee: readonly [number, number];
  front: boolean;
  beat: number;
  far?: boolean;
  hind?: HindSpec;
};

export type LegShape = {
  thigh: string;
  upper: string;
  lower: string;
  root: Point;
  elbow: Point;
  knee: Point;
  foot: Point;
  front: boolean;
  beat: number;
  far: boolean;
  bones?: HindBones;
};

export type AnimalLegs = {
  torso: string;
  legs: readonly LegShape[];
};

export function outlinePoints(d: string): Point[] {
  return [...d.matchAll(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

const r1 = (n: number): number => Math.round(n * 10) / 10;

export const pathOf = (points: readonly Point[]): string => `M${points.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}Z`;

export const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

const ARC_STEPS = 8;

export function roundTop(first: Point, last: Point, inside: Point): Point[] {
  const [cx, cy] = middle(first, last);
  const radius = Math.hypot(last[0] - cx, last[1] - cy);
  const from = Math.atan2(last[1] - cy, last[0] - cx);
  const away = (turn: number): number =>
    Math.hypot(cx + radius * Math.cos(from + (turn * Math.PI) / 2) - inside[0], cy + radius * Math.sin(from + (turn * Math.PI) / 2) - inside[1]);
  const turn = away(1) > away(-1) ? 1 : -1;
  const arc: Point[] = [];
  for (let i = 1; i < ARC_STEPS; i++) {
    const angle = from + (turn * Math.PI * i) / ARC_STEPS;
    arc.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return arc;
}

function shapeAround(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Point, a: Point, b: Point): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly Point[]): Point[] => {
    const hull: Point[] = [];
    for (const p of list) {
      while (hull.length >= 2 && turn(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
      hull.push(p);
    }
    hull.pop();
    return hull;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

function thighShape(root: Point, rootRadius: number, legTop: readonly Point[]): Point[] {
  const circle: Point[] = [];
  for (let i = 0; i < 4 * ARC_STEPS; i++) {
    const angle = (Math.PI * i) / (2 * ARC_STEPS);
    circle.push([root[0] + rootRadius * Math.cos(angle), root[1] + rootRadius * Math.sin(angle)]);
  }
  return shapeAround([...circle, ...legTop]);
}

export function furthest(points: readonly Point[]): Point {
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  let best = points[0];
  let bestDistance = -1;
  for (const p of points) {
    const distance = Math.abs((bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax));
    if (distance > bestDistance) {
      best = p;
      bestDistance = distance;
    }
  }
  return best;
}

const LONGEST_EDGE = 12;

export function bendable(points: readonly Point[]): Point[] {
  return points.flatMap((p, i) => {
    const next = points[(i + 1) % points.length];
    const pieces = Math.ceil(Math.hypot(next[0] - p[0], next[1] - p[1]) / LONGEST_EDGE);
    return Array.from({ length: Math.max(1, pieces) }, (_, n): Point => [p[0] + ((next[0] - p[0]) * n) / pieces || p[0], p[1] + ((next[1] - p[1]) * n) / pieces || p[1]]);
  });
}

export function splitLegs(body: string, specs: readonly LegSpec[]): AnimalLegs {
  const points = outlinePoints(body);
  const legs = specs.map((spec): LegShape => {
    const [top, back] = spec.elbow;
    const [kneeIn, kneeOut] = spec.knee;
    const lowerRun = points.slice(kneeIn, kneeOut + 1);
    const upperRun = [...points.slice(top, kneeIn + 1), ...points.slice(kneeOut, back + 1)];
    const foot = furthest(points.slice(top, back + 1));
    const legTop = [points[back], ...roundTop(points[top], points[back], foot), points[top]];
    const whole = {
      root: spec.root,
      elbow: middle(points[top], points[back]),
      foot: lowerRun.reduce((low, p) => (p[1] > low[1] ? p : low)),
      front: spec.front,
      beat: spec.beat,
      far: spec.far ?? false,
    };
    if (spec.hind) {
      const { stifle, hock, fetlock } = spec.hind;
      const skin = hindSkin(spec.root, spec.rootRadius, spec.hind, points.slice(top, back + 1));
      return { ...whole, thigh: pathOf(skin), upper: "", lower: "", knee: fetlock, bones: { stifle, hock, skin } };
    }
    return {
      ...whole,
      thigh: pathOf(thighShape(spec.root, spec.rootRadius, legTop)),
      upper: pathOf([...upperRun, ...legTop.slice(1, -1)]),
      lower: pathOf([...lowerRun, ...roundTop(points[kneeIn], points[kneeOut], furthest(lowerRun))]),
      knee: middle(points[kneeIn], points[kneeOut]),
    };
  });
  const tops = new Set(specs.map((spec) => spec.elbow[0]));
  const backs = new Set(specs.map((spec) => spec.elbow[1]));
  const torso = points.filter((_, i) => !(tops.has(i) && backs.has(i)) && !specs.some(({ elbow: [top, back] }) => i > top && i < back));
  return { torso: pathOf(torso), legs };
}
