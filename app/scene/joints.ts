import * as T from "three";
import { group, clamp } from "./form";
import { spring } from "../../lib/gesture";
import type { Act } from "../../lib/acting";
import { sleeves, backplate, type Fabrics } from "./tailor";
import { gaiters, sash, floor } from "./hakama";
import { gild } from "./engraving";

const v = () => new T.Vector3();
const axis = new T.Vector3(0, -1, 0);
// Work in the character's space. The pole keeps the elbow on the outside
// of the ribs and the knee in front of the hip, even when the camera orbits.
export function chain(first: T.Group, second: T.Group, a: number, b: number) {
  const centre = v(),
    radial = v(),
    normal = v(),
    segment = v(),
    rot = new T.Quaternion();
  function align(bone: T.Group, start: T.Vector3, end: T.Vector3, size: number) {
    segment.subVectors(end, start);
    const length = segment.length();
    bone.position.copy(start);
    bone.scale.y = length / size;
    bone.quaternion.setFromUnitVectors(axis, segment.normalize());
  }
  return (shoulder: T.Vector3, hand: T.Vector3, pole: T.Vector3, twist: number) => {
    radial.subVectors(hand, shoulder);
    const d = Math.max(1e-5, radial.length());
    radial.multiplyScalar(1 / d);
    normal.copy(pole).addScaledVector(radial, -pole.dot(radial));
    if (normal.lengthSq() < 0.0001) {
      normal.set(0, 0, 1).addScaledVector(radial, -radial.z);
      if (normal.lengthSq() < 0.0001) normal.set(1, 0, 0);
    }
    const length = clamp(d, Math.abs(a - b) + 0.02, a + b - 0.012);
    const q = (length * length + a * a - b * b) / (2 * length);
    centre
      .copy(shoulder)
      .addScaledVector(radial, (q * d) / length)
      .addScaledVector(normal.normalize(), Math.sqrt(Math.max(0, a * a - q * q)));
    align(first, shoulder, centre, a);
    align(second, centre, hand, b);
    second.quaternion.multiply(rot.setFromAxisAngle(axis, twist));
    return centre;
  };
}

export function tailoring(actor: T.Group, body: T.Group, shoulders: T.Group[], kit: Fabrics, long: boolean) {
  const base = group(body),
    legsRoot = group(actor);
  backplate(base, shoulders, kit);
  const arms = [-1, 1].map((s) => {
    const { upper, fore } = sleeves(base, kit, s);
    return { s, upper, fore, reach: chain(upper, fore, 1.475, 1.461) };
  });
  const legs = long
    ? [-1, 1].map((s) => {
        const { thigh, shin, foot } = gaiters(legsRoot, kit, s);
        return { s, thigh, shin, foot, walk: chain(thigh, shin, 2.52, 2.436) };
      })
    : [];
  const belt = long ? sash(base, kit) : undefined;
  const joints = [
    ...arms.flatMap((arm) => [arm.upper, arm.fore]),
    ...legs.flatMap((leg) => [leg.thigh, leg.shin, leg.foot]),
    ...(belt?.panels ?? []),
    ...(belt?.ties ?? []),
  ];
  const shift = v(),
    elbow = v(),
    palm = v(),
    knee = v(),
    pelvis = v(),
    pivotPoint = v();
  const drag = spring(1.31, 0.629),
    rebound = spring(1.056, 0.593);
  const cuff = new T.Vector3(-0.218, -0.264, 0.044);
  const free = new T.Vector3(-0.221, -0.809, -0.167);
  const elbowTurn = [spring(2.42, 0.77), spring(2.19, 0.67)];
  gild(base);
  gild(legsRoot);
  const move = (
    time: number,
    dt: number,
    quiet: boolean,
    act: Act,
    gust: number,
    arm: T.Group,
    fist: T.Group,
  ) => {
    const step = act.step;
    const shiftX = act.weight * 0.206;
    const bow = act.bow;
    body.rotation.x = bow;
    body.rotation.y += act.turn * 0.64;
    body.rotation.z += 0.028 * act.weight;
    // Rotate around the waist and let the hips settle into the stance.
    pivotPoint.set(0, -3.464, 0).applyQuaternion(body.quaternion);
    body.position.x += shiftX - pivotPoint.x;
    body.position.y -= 3.464 + pivotPoint.y + 0.174 * act.bend;
    body.position.z -= pivotPoint.z;
    const hang = drag(body.rotation.z - 0.15 * gust + 0.31 * act.weight, dt, quiet);
    const inertia = rebound(bow + act.bend * 0.31, dt, quiet);
    for (const [i, link] of arms.entries()) {
      const { s, reach } = link;
      const bone = s < 0 ? arm : fist;
      shift.set(s * 1.49, s < 0 ? -1.549 : -1.298, s < 0 ? -0.161 : -0.062);
      palm
        .copy(s < 0 ? cuff : free)
        .multiply(bone.scale)
        .applyQuaternion(bone.quaternion)
        .add(bone.position);
      const high = clamp((palm.y + 3.46) * 0.556);
      elbow.set(s * (0.724 - 0.418 * high + 0.18 * act.spread), -0.391 - 0.732 * high, -0.327 + 0.31 * high);
      const turn = elbowTurn[i](bone.rotation.z * 0.052 + gust * 0.046, dt, quiet);
      reach(shift, palm, elbow, s * (0.314 + 0.14 * high + turn));
    }
    for (const { s, foot, walk } of legs) {
      const onFoot = clamp(s * step);
      foot.position.x = s * (1.124 + 0.093 * onFoot);
      foot.position.z = (s < 0 ? 0.286 : -0.178) + onFoot * 0.319;
      foot.position.y = floor + 0.619 + 0.124 * Math.sin(onFoot * Math.PI);
      foot.rotation.y = s * (0.346 + 0.123 * onFoot);
      foot.rotation.x = -0.044 * Math.sin(onFoot * Math.PI * 2);
      pelvis
        .set(s * 0.663, -4.162, 0)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      knee.set(s * 0.436, -0.079, 1);
      walk(pelvis, foot.position, knee, s * 0.199);
    }
    if (!belt) return;
    for (const [i, panel] of belt.panels.entries()) {
      const a = (i * Math.PI) / 4;
      panel.rotation.order = "YXZ";
      const skimming = 0.5 + 0.5 * Math.cos(a);
      panel.rotation.x =
        -bow * 0.69 -
        0.06 * inertia -
        0.043 -
        0.031 * skimming * act.bend -
        0.092 * clamp(Math.sin(a) * step);
      panel.rotation.y = a + 0.052 * hang + 0.014 * Math.sin(1.8 * time + 0.66 * i);
      panel.rotation.z = 0.049 * Math.sin(a) - 0.101 * hang + 0.042 * act.weight;
    }
    for (const [i, tie] of belt.ties.entries()) {
      const s = i ? 1 : -1;
      tie.rotation.set(
        -0.244 - 0.29 * inertia - 0.083 * Math.cos(time * 2.347 + i),
        0.13 * s,
        s * 0.362 + 0.236 * hang + 0.052 * Math.sin(3.541 * time - i),
      );
    }
  };
  return { joints, move, arms, legs, free, cuff };
}
