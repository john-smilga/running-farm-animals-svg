import { describe, expect, it } from "vitest";
import { ANIMAL_PICTURES } from "@/data/pictures";
import { rigOf } from "@/gallop/animal-rig";
import { lengths, turned, type LegTurns } from "@/gallop/leg-reach";
import { CANVAS, planEntrance, planExit } from "@/gallop/picture-entrance";
import { frameOf } from "@/gallop/picture-frame";
import type { LegShape, Point } from "@/gallop/picture-legs";
import { movingPose, standingPose } from "@/gallop/picture-pose";
import { footAt } from "@/gallop/picture-steps";

const WIDTHS = [620, 700, 1000, 1300, 1560];
const JOINTS = ["root", "elbow", "knee"] as const;

function footOf(leg: LegShape, hip: Point, turns: LegTurns): Point {
  const [upper, lower] = lengths(leg, turned(leg.foot, turns.knee, leg.knee));
  const [ux, uy] = turned(upper, turns.root, [0, 0]);
  const [lx, ly] = turned(lower, turns.root + turns.elbow, [0, 0]);
  return [hip[0] + ux + lx, hip[1] + uy + ly];
}

describe.each(["beef", "pork"] as const)("%s", (animal) => {
  const rig = rigOf(ANIMAL_PICTURES[animal], animal);

  describe.each(WIDTHS)("on a card %i units wide", (width) => {
    const entrance = planEntrance(rig, animal, width);
    const exit = planExit(rig, animal, width);

    it.each([["running in", entrance], ["running out", exit]] as const)("keeps planted feet in place while %s", (_, moves) => {
      let worst = 0;
      for (let ms = 0; ms <= moves.endAt; ms++) {
        const pose = movingPose(rig, animal, moves, ms);
        pose.legs.forEach(({ hip, turns }, i) => {
          const planned = footAt(moves.steps[i], ms);
          if (planned.lift !== 0) return;
          const [x, y] = footOf(rig.legs[i], hip, turns);
          worst = Math.max(worst, Math.hypot(x + pose.shift - planned.x, y - rig.legs[i].foot[1]));
        });
      }
      expect(worst).toBeLessThan(0.01);
    });

    it.each([["running in", entrance], ["running out", exit]] as const)("never jerks while %s", (_, moves) => {
      let drop = 0;
      let turn = 0;
      let before = movingPose(rig, animal, moves, 0);
      for (let ms = 1; ms <= moves.endAt; ms++) {
        const pose = movingPose(rig, animal, moves, ms);
        drop = Math.max(drop, Math.abs(pose.body.drop - before.body.drop));
        pose.legs.forEach(({ turns }, i) => {
          for (const joint of JOINTS) turn = Math.max(turn, Math.abs(turns[joint] - before.legs[i].turns[joint]));
        });
        before = pose;
      }
      expect(drop).toBeLessThan(1);
      expect(turn).toBeLessThan(4);
    });

    it("ends the entrance exactly as it stands", () => {
      const last = frameOf(rig, movingPose(rig, animal, entrance, entrance.endAt));
      const rest = frameOf(rig, standingPose(rig, { head: 0, ear: 0, tail: 0, swell: 0, feet: [] }));
      expect(last.torso).toBe(rest.torso);
    });

    it("is out of sight when it leaves", () => {
      expect(movingPose(rig, animal, exit, exit.endAt).shift).toBeLessThanOrEqual(-(width + CANVAS) / 2 + 1);
    });
  });
});
