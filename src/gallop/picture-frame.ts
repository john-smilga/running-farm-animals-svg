import { bentLeg } from "@/gallop/hind-leg";
import type { AnimalRig } from "@/gallop/animal-rig";
import type { LegTurns } from "@/gallop/leg-reach";
import { bent, bentWithSkin, turnAt, type Pull } from "@/gallop/picture-back";
import { pathOf, type Point } from "@/gallop/picture-legs";
import type { AnimalPose } from "@/gallop/picture-pose";

export type AnimalFrame = {
  torso: string;
  legs: readonly { hip: string; elbow: string; knee: string; skin?: string }[];
  head: string;
  ear: string;
  tail: string;
  web: number;
  shadow: { cx: number; rx: number; opacity: number };
};

const SHADOW_PAST = 50;

const round = (n: number): number => Math.round(n * 100) / 100;

export const turnAround = (degrees: number, [x, y]: Point): string => `rotate(${round(degrees)} ${round(x)} ${round(y)})`;

const hung = (at: Point, [x, y]: Point, degrees: number): string => `translate(${round(x - at[0])} ${round(y - at[1])}) ${turnAround(degrees, at)}`;

const LEG_SKIN = 52;
const NECK_SKIN = 70;
const NEAR_SHARE = 0.6;
const FAR_SHARE = 0.3;
const FLANK_SKIN = 46;
const FLANK_AHEAD = 14;
const FLANK_FOLD = 10;
const FULL_BEND = 45;
const foldOf = ({ elbow }: LegTurns): number => Math.min(1, Math.max(0, -elbow / FULL_BEND));
const BUTTOCK_SKIN = 62;
const BUTTOCK: Point = [48, 22];

const WEB = 0.125;

const skinPulls = (rig: AnimalRig, pose: AnimalPose): Pull[] => [
  ...rig.legs.flatMap((leg, i): Pull[] => {
    const pull = { around: leg.root, degrees: pose.legs[i].turns.root, share: (leg.far ? FAR_SHARE : NEAR_SHARE) * pose.skin };
    if (!leg.bones) return [{ ...pull, at: leg.elbow, reach: LEG_SKIN }];
    const behind: Point = [leg.root[0] + BUTTOCK[0], leg.root[1] + BUTTOCK[1]];
    return [{ ...pull, at: [leg.bones.stifle[0] - FLANK_AHEAD, leg.bones.stifle[1]], reach: FLANK_SKIN, down: FLANK_FOLD * pose.skin * foldOf(pose.legs[i].turns) }, { ...pull, at: behind, reach: BUTTOCK_SKIN }];
  }),
  { at: rig.head.pivot, around: rig.head.pivot, degrees: pose.head, reach: NECK_SKIN, share: 0.6 * pose.skin },
];

export function frameOf(rig: AnimalRig, pose: AnimalPose): AnimalFrame {
  const { body } = pose;
  const pulls = pose.skin > 0 ? skinPulls(rig, pose) : [];
  const feet = rig.legs.map((leg) => leg.foot[0]);
  const high = Math.max(0, 8 - body.drop) / 8;
  return {
    torso: pathOf(rig.torso.map((p) => bentWithSkin(p, body, pulls))),
    legs: rig.legs.map((leg, i) => ({
      hip: hung(leg.root, pose.legs[i].hip, leg.bones ? 0 : pose.legs[i].turns.root),
      skin: leg.bones && pathOf(bentLeg(leg, leg.bones, pose.legs[i].turns)),
      elbow: turnAround(pose.legs[i].turns.elbow, leg.elbow),
      knee: turnAround(pose.legs[i].turns.knee, leg.knee),
    })),
    head: hung(rig.head.pivot, bent(rig.head.pivot, body), turnAt(rig.head.pivot[0], body) + pose.head),
    ear: rig.ear ? turnAround(pose.ear, rig.ear.pivot) : "",
    tail: hung(rig.tail.pivot, bentWithSkin(rig.tail.pivot, body, pulls), turnAt(rig.tail.pivot[0], body) + pose.tail),
    web: round(WEB * rig.legsShow * pose.skin),
    shadow: {
      cx: round(rig.middle - body.lean * 0.5),
      rx: round((Math.max(...feet.map((x) => Math.abs(x - rig.middle))) + SHADOW_PAST) * (1 - 0.05 * high)),
      opacity: round(0.34 - 0.08 * high * pose.skin),
    },
  };
}

