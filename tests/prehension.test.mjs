import test from "node:test";
import assert from "node:assert/strict";
import { Vector3, Group, Quaternion } from "three";
import { grooming } from "../app/scene/grooming.ts";
import { heel, wristBasis, phalanges, wristPath } from "../app/scene/prehension.ts";
import { slot } from "../lib/stagecraft.ts";
const grips = [...Object.keys(slot), "rail", "saucer", "pinch", "roll", "resolve"];
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test("les quatre doigts restent au contact quand le poignet s’incline", () => {
  for (const left of [false, true]) {
    const hand = phalanges(left);
    const scale = left ? 0.00478 : 0.00481;
    const pads = () => [0, 1, 2, 3].map((d) => hand.frame[(d * 11 + 7) * 3].clone().multiplyScalar(scale));
    for (const shape of grips) {
      const anchor = new Vector3(...heel(shape));
      hand.build(shape, 0, anchor);
      const home = pads();
      const change = new Vector3(0.076, -0.086, 0.034);
      hand.build(shape, 0, anchor.add(change));
      const rotation = change.applyQuaternion(wristBasis);
      pads().forEach((p, i) => near(p.sub(home[i]).distanceTo(rotation), 0));
    }
  }
});
test("le bol ouvre la pince et les doigts gardent leur épaisseur en quittant le bord", () => {
  const hand = phalanges(false);
  const close = (kind) => hand.build(kind, 0, new Vector3(...heel(kind)));
  function size() {
    const thumb = hand.frame[(44 + 7) * 3],
      middle = hand.frame[(11 + 5) * 3];
    return thumb.distanceTo(middle) * 0.00481;
  }
  close("kunai");
  const thin = size();
  close("tea");
  assert.ok(size() > thin + 0.35);
  for (const kind of grips) {
    for (let i = 0; i <= 24; i++) {
      hand.build("rail", 1, new Vector3(...heel("rail")));
      hand.build(kind, 1 - i / 24, new Vector3(...heel(kind)), i / 24);
      for (let j = 0; j < 66; j++) {
        const [p, a, b] = hand.frame.slice(3 * j, 3 * j + 3);
        assert.ok(Number.isFinite(p.lengthSq()) && a.length() > 0 && b.length() > 0);
        near(a.dot(b), 0, 0.0001);
      }
    }
  }
});
test("au passage de 180 degrés le bras continue du même côté puis revient sans tour complet", () => {
  const axis = new Vector3(0.342, 0.94, 0).normalize();
  const turn = wristPath(),
    bone = new Group(),
    prev = new Quaternion(),
    goal = new Quaternion();
  let peak = 0;
  for (let f = 0; f <= 120; f++) {
    const progress = 1 - Math.abs(60 - f) / 60;
    goal.setFromAxisAngle(axis, Math.PI + 0.054 * Math.sin(0.253 * f));
    // Les deux écritures d'une même rotation sont équivalentes.
    if (f % 2) goal.set(-goal.x, -goal.y, -goal.z, -goal.w);
    bone.quaternion.identity();
    turn(bone, goal, progress, "rail", 0, false);
    peak = Math.max(peak, prev.angleTo(bone.quaternion));
    prev.copy(bone.quaternion);
  }
  assert.ok(peak < 0.1);
  near(bone.quaternion.angleTo(new Quaternion()), 0);
});
test("la barbe suit la pince puis retombe pendant que la main continue son geste", () => {
  const stroke = grooming();
  for (let i = 0; i < 80; i++) {
    const p = stroke(2.81 + i * 0.021);
    near(p.touch, 1);
    near(p.gap.distanceTo(p.tip), 0);
  }
  const release = stroke(5.041);
  near(release.touch, 0);
  assert.ok(release.gap.distanceTo(release.tip) > 1);
  const idle = stroke(6.7);
  near(idle.bend.x, 0);
  near(idle.bend.y, 0);
  near(idle.weight, 0);
});
