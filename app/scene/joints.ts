import * as T from "three";
import { group, clamp } from "./form";
import { spring } from "../../lib/gesture";
import { ramp, type Steps } from "../../lib/stagecraft";
import type { Act } from "../../lib/acting";
import { sleeves, backplate, type Fabrics } from "./tailor";
import { gaiters, sash, floor } from "./hakama";
import { gild } from "./engraving";

const v = () => new T.Vector3();
// The forearm sometimes points straight up. Align it from the forward
// axis to avoid the 180-degree singularity of the downward reference.
const forward = new T.Vector3(0, 0, 1);
const toFront = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), forward);
const axis = new T.Vector3(0, -1, 0);
// Work in the character's space. The pole keeps the elbow on the outside
// of the ribs and the knee in front of the hip, even when the camera orbits.
export function chain(first: T.Group, second: T.Group, a: number, b: number, elbow = false) {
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
    segment.normalize();
    if (elbow && bone === second) bone.quaternion.setFromUnitVectors(forward, segment).multiply(toFront);
    else bone.quaternion.setFromUnitVectors(axis, segment);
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
    return { s, upper, fore, reach: chain(upper, fore, 1.475, 1.461, true) };
  });
  const legs = long
    ? [-1, 1].map((s) => {
        const { thigh, shin, foot } = gaiters(legsRoot, kit, s);
        const shadow = group(legsRoot);
        const material = new T.MeshBasicMaterial({
          color: 0x130b13,
          transparent: true,
          opacity: 0.61,
          depthWrite: false,
        });
        const sole = new T.Mesh(new T.CircleGeometry(1, 28), material);
        sole.rotation.x = -Math.PI * 0.5;
        shadow.add(sole);
        return { s, thigh, shin, foot, shadow, material, walk: chain(thigh, shin, 2.52, 2.436) };
      })
    : [];
  const belt = long ? sash(base, kit) : undefined;
  const joints = [
    ...arms.flatMap((arm) => [arm.upper, arm.fore]),
    ...legs.flatMap((leg) => [leg.thigh, leg.shin, leg.foot, leg.shadow]),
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
  // A small second mark on the other side of the dais, for a player who
  // is moving a pile. Commit a whole step even if the pointer changes.
  let mark = 0,
    from = 0,
    destination = 0,
    since = -20,
    lastTurn = -9;
  const pace = { left: 0, right: 0, riseLeft: 0, riseRight: 0 };
  function crossing(t: number, dir: number, reset: boolean, trip: Steps) {
    if (reset) {
      from = mark = destination = 0;
      since = -20;
      lastTurn = t - 2;
    }
    const go = dir !== 0 && trip.feet === 0;
    if (t - since > 1.024 && (t - lastTurn > 2.66 || !go)) {
      const desired = go ? (dir < 0 ? -0.596 : 0.817) : 0;
      if (Math.abs(desired - mark) > 0.01) {
        from = mark;
        destination = desired;
        since = t;
        if (go) lastTurn = t;
      }
    }
    const sign = destination - from;
    const a = sign > 0 ? 0.357 : 0,
      b = sign > 0 ? 0 : 0.357;
    const l = ramp(t - since, a, a + 0.547),
      r = ramp(t - since, b, b + 0.547);
    pace.left = from + sign * l;
    pace.right = from + sign * r;
    pace.riseLeft = Math.sin(Math.PI * l) * Math.min(1, Math.abs(sign));
    pace.riseRight = Math.sin(Math.PI * r) * Math.min(1, Math.abs(sign));
    mark = (pace.left + pace.right) / 2;
  }
  // Body transforms must be final before solving either hand. A wrist
  // touching a fixed object must not inherit the breath of the chest.
  function stance(time: number, act: Act, m: Steps, dir: number, quiet: boolean) {
    crossing(time, dir, quiet, m);
    const bow = act.bow + m.bend;
    body.rotation.order = "YXZ";
    body.rotation.x = bow;
    body.rotation.y += act.turn * 0.64 + m.turn + 0.034 * (pace.right - pace.left);
    body.rotation.z += 0.028 * act.weight + m.slant + 0.045 * (m.riseL - m.riseR);
    pivotPoint.set(0, -3.464, 0).applyQuaternion(body.quaternion);
    body.position.x += act.weight * 0.206 - pivotPoint.x + m.bodyX + mark;
    body.position.y -=
      3.464 +
      pivotPoint.y +
      0.174 * act.bend +
      0.202 * m.stoop +
      m.bounce +
      0.091 * (pace.riseLeft + pace.riseRight);
    body.position.z += m.bodyZ - pivotPoint.z;
  }
  const short = v(),
    baseJoint = v();
  const move = (
    time: number,
    dt: number,
    quiet: boolean,
    act: Act,
    gust: number,
    arm: T.Group,
    fist: T.Group,
    m: Steps,
  ) => {
    const step = act.step;
    const bow = act.bow + m.bend;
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
      // Clavicle leads the reach. It can lift and slide forwards under
      // the shoulder plate without pulling the upper arm out of its socket.
      const distance = short.subVectors(palm, shift).length();
      const high = clamp((palm.y + 3.46) * 0.556);
      const lift = 0.147 * clamp((palm.y + 1.603) * 0.731);
      shift.y += lift;
      baseJoint.copy(shift);
      shift.addScaledVector(short.normalize(), clamp((distance - 2.423) * 0.586, 0, 0.435));
      const badge = shoulders.find((b) => Math.sign(b.position.x) === s);
      if (badge) {
        badge.position.y += lift * 0.89 + 0.632 * (shift.y - baseJoint.y);
        badge.rotation.x = -0.114 * high - 0.082 * m.stoop;
        badge.rotation.y = s * (0.084 * high + 0.296 * (shift.z - baseJoint.z));
        badge.rotation.z += s * 0.114 * clamp((Math.abs(palm.x) - 1.75) * 0.83);
      }
      elbow.set(s * (0.724 - 0.418 * high + 0.18 * act.spread), -0.391 - 0.732 * high, -0.327 + 0.31 * high);
      // The pole stays below and outside the ribs during transfers.
      // Let the elbow trail the hand as he brings it up to his mouth.
      const handling = s < 0 ? m.reach : m.carry;
      elbow.x += s * 0.296 * handling;
      elbow.z -= 0.234 * handling;
      elbow.y -= 0.318 * handling;
      const turn = elbowTurn[i](
        (bone.quaternion.z * bone.quaternion.w + bone.quaternion.x * bone.quaternion.y) * 0.112 +
          gust * 0.046,
        dt,
        quiet,
      );
      reach(shift, palm, elbow, s * (0.314 + 0.14 * high + turn));
    }
    for (const { s, foot, walk, shadow, material } of legs) {
      const onFoot = clamp(s * step);
      const tableLead = s < 0;
      const drift = tableLead ? pace.left : pace.right;
      const n = tableLead ? m.out : m.follow;
      const open = tableLead ? m.lead : m.trail;
      const rolling = (tableLead ? m.riseL : m.riseR) + (tableLead ? pace.riseLeft : pace.riseRight);
      const lift = 0.124 * Math.sin(onFoot * Math.PI) + 0.288 * rolling;
      foot.position.x = s * (1.124 + 0.093 * onFoot) - open + drift;
      foot.position.z =
        (s < 0 ? 0.286 : -0.178) +
        onFoot * 0.319 +
        (tableLead ? 0.047 : 0.619) * n * (open > 0 ? 1 : 0) +
        0.075 * rolling;
      foot.position.y = floor + 0.619 + lift;
      foot.rotation.y =
        s * (0.346 + 0.123 * onFoot) - (open > 0 ? (tableLead ? 0.57 : 0.422) * n : 0) + 0.113 * drift;
      foot.rotation.x = -0.044 * Math.sin(onFoot * Math.PI * 2) + rolling * (0.146 - 0.332 * n);
      foot.rotation.z = -s * 0.055 * rolling;
      shadow.position.copy(foot.position);
      shadow.position.y = floor + 0.016;
      shadow.position.z += 0.198;
      shadow.rotation.y = foot.rotation.y;
      shadow.scale.set(0.52 + lift, 1, 1.023 + lift * 0.51);
      material.opacity = 0.648 - 1.144 * lift;
      pelvis
        .set(s * 0.663, -4.162, 0)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      knee.set(s * 0.436 + 0.63 * m.turn, -0.079, 1);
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
        0.116 * skimming * (m.riseL + m.riseR) -
        0.092 * clamp(Math.sin(a) * step);
      panel.rotation.y = a + 0.052 * hang + 0.014 * Math.sin(1.8 * time + 0.66 * i);
      panel.rotation.z = 0.049 * Math.sin(a) - 0.101 * hang + 0.042 * act.weight;
    }
    for (const [i, tie] of belt.ties.entries()) {
      const s = i ? 1 : -1;
      tie.rotation.set(
        -0.244 - 0.29 * inertia - 0.083 * Math.cos(time * 2.347 + i),
        0.13 * s,
        s * 0.362 + 0.236 * hang + 0.052 * Math.sin(3.541 * time - i) + 0.19 * (m.riseL - m.riseR),
      );
    }
  };
  return { joints, stance, move, arms, legs, free, cuff };
}
