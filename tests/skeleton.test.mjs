import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { group } from "../app/scene/form.ts";
import { skeleton } from "../app/scene/skeleton.ts";
import { performanceAt } from "../lib/acting.ts";
import { trip } from "../lib/stagecraft.ts";

// Model the reference frames and use a single marker in place of each
// high-resolution piece. The hierarchy and the solver are the live ones.
function actor() {
  const root = new T.Group();
  root.position.set(1, 2, -0.5);
  root.rotation.set(0.07, -0.12, 0.041);
  root.scale.setScalar(0.72);
  const waist = group(root);
  const chest = group(root);
  const head = group(chest, 0, 0.072, 0.022);
  const chin = group(head, 0, -0.5, 0.82);
  head.scale.set(1.026, 0.993, 1.012);
  const throat = group(chest),
    plate = group(chest, 0, -1.7, 1);
  const hands = [],
    pads = [],
    arms = [],
    legs = [],
    digits = [],
    feet = [];
  for (const s of [-1, 1]) {
    const hand = group(chest, 1.9 * s, -3.1, 1.18);
    hand.scale.set(0.92, 1.06, 0.95);
    hands.push(hand);
    digits.push(group(hand, 0.086 * s, 0.37, 0.27));
    pads.push(group(chest, 1.02 * s, -0.75, 0.17));
    const upper = group(chest, 1.49 * s, -1.364, -0.13);
    const fore = group(chest, 1.86 * s, -2.61, 0.26);
    group(upper);
    group(fore);
    arms.push({ s, upper, fore });
    const thigh = group(root, 0.663 * s, -4.162, 0);
    const shin = group(root, s, -6.47, 0.42);
    const foot = group(root, s, -8.84, -0.27);
    feet.push(group(foot, 0, -0.4, 0));
    legs.push({ s, thigh, shin, foot });
  }
  const rig = skeleton(root, chest, head, throat, hands, pads, waist, arms, legs);
  function frame(dt, load = 0, quiet = false, move = trip(undefined, 0, false)) {
    const act = performanceAt(undefined, 0);
    const cue = { lead: load, raise: Math.abs(load), breath: 0, voice: 0, shrug: 0, lean: 0, reset: false };
    const pace = { left: 0, right: 0, riseLeft: 0, riseRight: 0 };
    chest.position.setScalar(0);
    chest.rotation.set(0, 0, 0, "YXZ");
    rig.stance(dt, act, move, pace, 0, cue, quiet);
    head.rotation.set(-0.15, 0.31 - rig.compensation, -0.7 * chest.rotation.z);
    rig.look();
    arms.forEach(({ s, upper, fore }, i) => {
      const w = Math.max(0, load * s);
      const hand = hands[i];
      hand.position.set(s * (1.9 - 0.8 * w), -3.1 + 3 * w, 1.18 + 0.59 * w);
      hand.rotation.set(0.23 * w, -s * 0.9 * w, 0.65 * w);
      const collar = rig.collars[i];
      upper.position.copy(collar.place(hand.position, cue, act, move, dt, quiet));
      upper.rotation.z = s * w * 0.13;
      upper.scale.y = 1 + 0.09 * w;
      fore.rotation.set(-0.64 - 1.6 * w, s * 0.73 * w, -s * 0.34);
      fore.scale.y = 1 - 0.08 * w;
      collar.solve();
    });
    rig.plant();
    root.updateMatrixWorld(true);
  }
  return { root, chest, head, chin, plate, hands, pads, feet, digits, rig, frame };
}
const position = (o) => o.getWorldPosition(new T.Vector3());
const near = (a, b, eps = 1e-6) => assert.ok(a.distanceTo(b) < eps, `${a.toArray()} ≠ ${b.toArray()}`);
test("la colonne porte la cuirasse, la nuque et les deux chaînes jusqu'aux mains et aux pieds", () => {
  const { root, plate, rig, digits, feet } = actor();
  const names = (o) => {
    const names = [];
    for (let b = o; b; b = b.parent) if (b.isBone) names.push(b.name);
    return names;
  };
  assert.deepEqual(names(plate), ["Chest", "Spine", "Hips"]);
  assert.deepEqual(names(rig.neck), ["Neck", "Chest", "Spine", "Hips"]);
  for (const [i, s] of ["R", "L"].entries()) {
    assert.deepEqual(names(digits[i]), [
      "Hand." + s,
      "Forearm." + s,
      "UpperArm." + s,
      "Clavicle." + s,
      "Chest",
      "Spine",
      "Hips",
    ]);
    assert.deepEqual(names(feet[i]), ["Foot." + s, "Shin." + s, "Thigh." + s, "Hips"]);
  }
  const namesSeen = new Set();
  root.traverse((o) => {
    if (o.isBone) namesSeen.add(o.name);
  });
  assert.equal(namesSeen.size, 19);
});
test("la clavicule du bras levé monte et avance, le bassin contrebalance et les pieds gardent leur appui", () => {
  for (const side of [-1, 1]) {
    const { rig, frame, pads, feet } = actor();
    frame(1 / 60);
    const i = side < 0 ? 0 : 1;
    const origin = rig.collars[i].socket.clone();
    const before = pads.map(position);
    const planted = feet.map(position);
    for (let n = 0; n < 65; n++) frame(1 / 60, side);
    const raised = rig.collars[i].socket;
    assert.ok(raised.y - origin.y > 0.21);
    assert.ok(raised.z - origin.z > 0.11);
    assert.ok(position(pads[i]).distanceTo(before[i]) > 0.16);
    assert.ok(rig.hips.position.x * side > 0.08);
    assert.ok(rig.hips.rotation.y * rig.chest.rotation.y < 0);
    assert.ok(Math.abs(rig.spine.rotation.z) > 0.015);
    feet.forEach((f, j) => near(position(f), planted[j]));
    for (let n = 0; n < 118; n++) frame(1 / 60);
    near(rig.collars[i].socket, origin, 0.0001);
    pads.forEach((p, j) => near(position(p), before[j], 0.0001));
  }
});
test("les mouvements du torse et l'allongement des manches ne déplacent ni les doigts ni le menton hors cible", () => {
  const { frame, hands, digits, chin, head, chest, plate } = actor();
  for (let f = 0; f <= 240; f++) {
    frame(1 / 30, Math.sin(f * 0.095), false, trip("tea", f / 30, false));
    near(position(plate), chest.localToWorld(plate.position.clone()));
    near(position(chin), head.localToWorld(chin.position.clone()));
    digits.forEach((d, i) => near(position(d), hands[i].localToWorld(d.position.clone())));
  }
});
test("mêmes appuis à 20, 60 ou 120 images par seconde, sans résidu en mouvement réduit", () => {
  const poses = [20, 60, 120].map((rate) => {
    const { frame, pads } = actor();
    frame(1 / rate);
    const rest = pads.map(position);
    for (let i = 0; i < rate; i++) frame(1 / rate, -1);
    const lifted = pads.map(position);
    frame(1 / rate, 0, true);
    pads.forEach((p, i) => near(position(p), rest[i]));
    return lifted;
  });
  for (const pose of poses.slice(1)) pose.forEach((v, i) => near(v, poses[0][i], 0.001));
});
