export type Travel = {
  t0: number;
  t1: number;
  from: number;
  to: number;
  ease: (part: number) => number;
};

export const travelAt = ({ t0, t1, from, to, ease }: Travel, ms: number): number => from + (to - from) * ease(Math.min(1, Math.max(0, (ms - t0) / (t1 - t0))));

const JUST_AFTER = 1e-4;

function timeAt(travel: Travel, gone: number): number {
  const part = gone / Math.abs(travel.to - travel.from);
  if (part < 0) {
    const speed = travel.ease(JUST_AFTER) / JUST_AFTER;
    return travel.t0 + (part / speed) * (travel.t1 - travel.t0);
  }
  if (part === 0) return travel.t0;
  if (part >= 1) return travel.t1;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 30; i++) {
    const middle = (low + high) / 2;
    if (travel.ease(middle) < part) low = middle;
    else high = middle;
  }
  return travel.t0 + high * (travel.t1 - travel.t0);
}

export const goneAt = (travel: Travel, ms: number): number => Math.abs(travelAt(travel, ms) - travel.from);

export type StepFoot = { home: number; hip: number; reach: number; beat: number };

export type Stance = { from: number; until: number; x: number; slideFrom?: number; slideMs?: number };

export type Landing = { at: number; aside: number; skid: number };

export type Gait = {
  stride: number;
  carry: number;
  phase?: number;
  standsFirst: boolean;
  landings?: readonly Landing[];
};

const SWING_MS = 110;
const STAND_MS = 50;
const LAND_REACH = 0.95;

export function planSteps(feet: readonly StepFoot[], travel: Travel, gait: Gait): Stance[][] {
  const way = Math.abs(travel.to - travel.from);
  const dir = Math.sign(travel.to - travel.from) || 1;
  const { stride, carry, phase = 0 } = gait;
  return feet.map((foot, i) => {
    const stances: Stance[] = [];
    if (gait.standsFirst) {
      const turn = ((((foot.beat * stride + carry) % stride) + stride) % stride);
      const lift = Math.min(turn <= carry ? turn : 0, Math.max(foot.reach + dir * (foot.home - foot.hip), 0) * 0.9);
      stances.push({ from: -Infinity, until: timeAt(travel, lift), x: foot.home + travel.from });
    }
    for (let n = -3; n * stride < way + stride; n++) {
      const down = phase + (n + foot.beat) * stride;
      const up = down + carry;
      if (down >= way) break;
      if (gait.standsFirst ? down <= 0 : up <= -stride) continue;
      const previous = stances[stances.length - 1];
      const earliest = gait.standsFirst && previous ? previous.until + SWING_MS : -Infinity;
      const from = Math.max(timeAt(travel, down), earliest);
      const until = timeAt(travel, up);
      if (from < until) stances.push({ from, until, x: foot.hip + travel.from + dir * (down + carry / 2) });
    }
    const last = gait.landings?.[i];
    if (!last) return stances;
    const x = foot.home + travel.to + last.aside;
    const slideFrom = x - dir * last.skid;
    const ahead = Math.max(foot.reach * LAND_REACH - dir * (slideFrom - travel.to - foot.hip), 0);
    const from = Math.max(last.at, timeAt(travel, way - ahead));
    while (stances.length > 0 && stances[stances.length - 1].from > from - SWING_MS - STAND_MS) stances.pop();
    const previous = stances[stances.length - 1];
    if (previous) previous.until = Math.min(previous.until, from - SWING_MS);
    const slideMs = travel.t1 - from;
    stances.push({ from, until: Infinity, x, ...(last.skid > 0 && slideMs > 0 ? { slideFrom, slideMs } : {}) });
    return stances;
  });
}

const WALK_SWING = 0.38;

export function planWalk(feet: readonly StepFoot[], starts: readonly number[], travel: Travel, strides: number): Stance[][] {
  const cycle = (travel.t1 - travel.t0) / (strides - 1 + Math.max(...feet.map((f) => f.beat)) + WALK_SWING);
  return feet.map((foot, i) => {
    const stances: Stance[] = [{ from: -Infinity, until: 0, x: starts[i] }];
    for (let n = 0; n < strides; n++) {
      const lifts = travel.t0 + (n + foot.beat) * cycle;
      const from = lifts + WALK_SWING * cycle;
      stances[stances.length - 1].until = lifts;
      const until = lifts + cycle;
      const x = n === strides - 1 ? foot.home + travel.to : foot.hip + (travelAt(travel, from) + travelAt(travel, until)) / 2;
      stances.push({ from, until: Infinity, x });
    }
    return stances;
  });
}

export function joinSteps(first: readonly Stance[][], next: readonly Stance[][]): Stance[][] {
  return first.map((stances, i) => {
    const last = stances[stances.length - 1];
    if (Math.abs(last.x - next[i][0].x) > 1e-6) throw new Error(`Foot ${i} ends one way at ${last.x} and starts the next at ${next[i][0].x}`);
    return [...stances.slice(0, -1), { ...last, until: next[i][0].until }, ...next[i].slice(1)];
  });
}

export type FootPlace = {
  x: number;
  lift: number;
  carries: number;
  stood: number;
};

const smooth = (t: number): number => t * t * (3 - 2 * t);

const FADE_MS = 70;

export function footAt(stances: readonly Stance[], ms: number): FootPlace {
  for (let i = 0; i < stances.length; i++) {
    const s = stances[i];
    if (ms < s.from) {
      const before = stances[i - 1];
      if (!before) return { x: s.slideFrom ?? s.x, lift: 0, carries: 1, stood: 0 };
      const swing = s.from - before.until;
      const part = (ms - before.until) / swing;
      const fade = Math.min(FADE_MS, swing / 2);
      const toGround = Math.min(ms - before.until, s.from - ms);
      return { x: before.x + ((s.slideFrom ?? s.x) - before.x) * smooth(part), lift: Math.sin(Math.PI * part) ** 2, carries: smooth(Math.max(0, 1 - toGround / fade)), stood: -1 };
    }
    if (ms <= s.until) {
      const slide = s.slideFrom === undefined ? 1 : Math.min(1, (ms - s.from) / (s.slideMs || 1));
      const x = s.x + ((s.slideFrom ?? s.x) - s.x) * (1 - slide) ** 2;
      return { x, lift: 0, carries: 1, stood: Number.isFinite(s.until - s.from) ? (ms - s.from) / (s.until - s.from) : 0 };
    }
  }
  const last = stances[stances.length - 1];
  return { x: last?.x ?? 0, lift: 0, carries: 1, stood: 0 };
}
