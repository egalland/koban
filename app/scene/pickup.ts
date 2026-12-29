import { armBeat } from "../../lib/hosting";
import type { Curtain } from "../../lib/curtain";
import * as T from "three";
import type { Twirl } from "./moustache";
import type { BeardCue } from "./grooming";
import { heel, wristBasis, wristPath, type Grip, type ShapeHand, type Side } from "./prehension";
import { seat, type Cue } from "./regalia";
import { delivery } from "./delivery";
import { urushi } from "./urushi";
import { accessories } from "./accessories";
import type { Fabrics } from "./tailor";
import { ramp, railLevel, rim, tableX, tableZ, type Steps } from "../../lib/stagecraft";
import type { Prop } from "../../lib/interlude";

const v = () => new T.Vector3(),
  q = () => new T.Quaternion();
export type PlayersHands = {
  arm: T.Group;
  wrist: T.Group;
  grip: T.Group;
  metal: T.Group;
  thumb: T.Group;
  finger: T.Group;
  sockets: readonly T.Vector3[];
  cuff: T.Vector3;
  fist: T.Group;
  palm: T.Group;
  free: T.Vector3;
  knuckle: T.Group;
  thenar: T.Group;
  grasp: ShapeHand;
};

export function business(
  actor: T.Group,
  head: T.Group,
  beard: T.Group,
  comb: BeardCue,
  whiskers: T.Group,
  curl: Twirl,
  h: PlayersHands,
  kit: Fabrics,
) {
  const body = h.arm.parent!;
  const stage = accessories(actor, kit),
    carry = delivery(actor, head);
  const polish = urushi(stage, h);
  const inv = q(),
    rest = q(),
    orient = q(),
    goal = q(),
    base = q(),
    id = q(),
    euler = new T.Euler();
  const right = wristBasis.clone().invert();
  const left = new T.Quaternion(right.x, -right.y, -right.z, right.w);
  const centre = v(),
    local = v(),
    shift = v(),
    cuff = v(),
    pass = v(),
    hand = v(),
    aim = v();
  const seatQ = q().setFromEuler(new T.Euler(-0.053, 0.38, 0.04));
  const pinch = q().setFromEuler(new T.Euler(0.245, 1.161, 2.346, "YXZ"));
  function toBody(to: T.Vector3) {
    return to.sub(body.position).applyQuaternion(inv);
  }
  const reach = v(),
    pole = v(),
    normal = v(),
    shoulder = v(),
    guide = v(),
    anchor = v(),
    desired = v(),
    delta = v();
  const turnBack = q();
  // Direction of the palm and axis of the knuckles in body space.
  // Shared with the upper arm solver at the end of each frame.
  const drives = [-1, 1].map((side) => ({
    load: 0,
    line: v(),
    across: v(),
    pivot: side === -1 ? h.wrist : h.palm,
  }));
  const ringFrame = q(),
    up = v(),
    rightward = v(),
    along = v(),
    frame = new T.Matrix4(),
    toRim = v();
  const railPose = v();
  // First compute the direction of a forearm which could reach this
  // point with a neutral wrist. Only the heel flexes towards that line.
  // The axis between the opposed fingertips stays locked to the prop.
  function seatHeel(side: Side, point: T.Vector3, angle: T.Quaternion, g: Grip) {
    const isLeft = side === 1;
    const [x, y, z] = heel(g);
    anchor.set(x, y, z);
    // The wrist follows the working socket, including its glide round
    // the ribs on the previous frame. The actual grip stays on the prop.
    shoulder.copy(h.sockets[isLeft ? 1 : 0]);
    reach.copy(point).sub(body.position).applyQuaternion(inv).sub(shoulder);
    const d = Math.max(0.31, reach.length());
    reach.normalize();
    const high = ramp(point.y, -3.6, -0.84);
    pole.set(side * (0.91 - 0.269 * high), -0.786 - 0.574 * high, -0.352);
    if (g === "rail") pole.set(-0.814, -0.294, -0.212);
    normal.copy(pole).addScaledVector(reach, -pole.dot(reach)).normalize();
    const a = 1.475,
      b = 1.461 + anchor.length();
    const along = T.MathUtils.clamp((d * d + a * a - b * b) / (2 * d), -a, a);
    guide
      .copy(reach)
      .multiplyScalar(d - along)
      .addScaledVector(normal, -Math.sqrt(Math.max(0, a * a - along * along)))
      .normalize()
      .applyQuaternion(body.quaternion);
    desired.copy(guide).applyQuaternion(turnBack.copy(angle).invert()).multiplyScalar(anchor.length());
    if (isLeft) desired.x *= -1;
    delta.copy(desired).sub(anchor);
    const lean =
      g === "saucer"
        ? 0.328
        : g === "rail"
          ? 0.263
          : g === "tea"
            ? 0.328
            : g === "pinch"
              ? 0.381
              : g === "oni" || g === "kabuto" || g === "lens"
                ? 0.61
                : 0.493;
    delta.x = T.MathUtils.clamp(delta.x, -0.218, 0.298);
    delta.z = T.MathUtils.clamp(delta.z, -0.379, 0.064);
    anchor.add(delta.clampLength(0, lean)).setLength(b - 1.461);
    if (g === "rail") {
      const breadth = 0.136;
      const length = b - 1.461;
      const y = T.MathUtils.clamp(desired.y, -0.528, 0.36);
      anchor.set(breadth, y, Math.sqrt(length * length - breadth * breadth - y * y));
      const roll = T.MathUtils.clamp(
        Math.atan2(desired.x, desired.z) - Math.atan2(breadth, anchor.z),
        -0.641,
        0.437,
      );
      angle.multiply(turnBack.setFromAxisAngle(up.set(0, 1, 0), roll));
    }
    return anchor;
  }
  const turnHand = wristPath();
  let depositing = false;
  function toolHand(
    s: Side,
    mark: T.Vector3,
    angle: T.Quaternion,
    amount: number,
    open: number,
    kind: Grip,
    travel: number,
    fromRim = false,
  ) {
    if (amount <= 0) return;
    const near = s === -1;
    const bone = near ? h.arm : h.fist;
    seatHeel(s, mark, angle, kind);
    local.copy(anchor);
    if (!near) local.x *= -1;
    cuff.copy(mark).sub(local.applyQuaternion(angle));
    // Open above the prop, drop onto it, then tighten the finger joints.
    if (open && kind !== "rail") {
      shift.set(0, 0.026, -0.058).multiplyScalar(open).applyQuaternion(angle);
      cuff.add(shift);
    }
    toBody(cuff);
    const ref = near ? h.cuff : h.free;
    centre.copy(ref).multiply(bone.scale).applyQuaternion(bone.quaternion).add(bone.position);
    orient
      .copy(inv)
      .multiply(angle)
      .multiply(near ? right : left);
    turnHand(bone, orient, amount, kind, near ? (fromRim ? 2 : 0) : 1, depositing);
    centre.lerp(cuff, amount);
    const clear = kind === "rail" ? 0.603 : fromRim ? 0.264 : 0.412;
    centre.y += travel * clear;
    centre.z += travel * (fromRim ? 0.114 : 0.421);
    centre.x += travel * s * (fromRim ? -0.158 : 0.262);
    shift.copy(ref).multiply(bone.scale).applyQuaternion(bone.quaternion);
    bone.position.copy(centre).sub(shift);
    if (fromRim) anchor.lerp(railPose, 1 - amount);
    const drive = drives[near ? 0 : 1];
    drive.load = fromRim ? 1 : amount;
    drive.line
      .copy(anchor)
      .applyQuaternion(wristBasis)
      .multiply(bone.scale)
      .applyQuaternion(bone.quaternion)
      .normalize();
    drive.across
      .set(0, 1, 0)
      .applyQuaternion(wristBasis)
      .multiply(bone.scale)
      .applyQuaternion(bone.quaternion)
      .normalize();
    h.grasp(s, fromRim ? 1 : amount, open, kind, anchor, fromRim ? amount : 1);
    if (near) {
      h.wrist.quaternion.slerp(id, amount);
      h.thumb.quaternion.slerp(id, amount);
      h.finger.quaternion.slerp(id, amount);
    } else {
      h.palm.quaternion.slerp(id, amount);
      h.knuckle.quaternion.slerp(id, amount);
      h.thenar.quaternion.slerp(id, amount);
    }
  }
  function turnPlate(m: Steps, coin: boolean) {
    const a = m.wheel.angle,
      elapsed = m.elapsed;
    const press = ramp(elapsed, coin ? 0.908 : 0.264, 1.526);
    const release = ramp(elapsed, 2.075, 2.457);
    const hover = ramp(elapsed, 1.344, 1.532);
    const arc = Math.sin(press * Math.PI);
    const radius = rim + 0.088 * (1 - hover) + 0.127 * release;
    toRim.set(
      tableX + Math.sin(a) * radius,
      railLevel + 0.147 * (1 - hover) + 0.281 * release,
      tableZ + Math.cos(a) * radius,
    );
    // Y is the tangent of the revolving circular moulding at this point.
    // The full palm faces inwards, four fingers hook below the moulding.
    up.set(Math.cos(a), 0, -Math.sin(a));
    along.set(-0.106 * Math.sin(a), -1, -0.106 * Math.cos(a)).normalize();
    rightward.crossVectors(up, along);
    ringFrame.setFromRotationMatrix(frame.makeBasis(rightward, up, along));
    toolHand(-1, toRim, ringFrame, press, 1 - m.wheel.contact, "rail", arc);
    railPose.copy(anchor);
  }
  const brush = v(),
    trace = q(),
    pin = v();
  function combBeard() {
    if (!comb.weight) return;
    const { gap, stroke, flick, weight, touch } = comb;
    brush.copy(gap);
    beard.localToWorld(brush);
    actor.worldToLocal(brush);
    // Opposed pad and index on either side of the same bundle of hair.
    trace.setFromEuler(
      euler.set(
        -0.37 + 0.133 * stroke - 0.431 * flick,
        -1.421 - 0.212 * stroke + 0.98 * flick,
        0.213 - 0.239 * stroke - 0.489 * flick,
        "YXZ",
      ),
    );
    brush.sub(pin.set(0, 0.209, 0.037).applyQuaternion(trace));
    toolHand(1, brush, trace, weight, 1 - touch, "pinch", Math.sin(Math.PI * weight) * 0.842);
  }
  function twirlTip() {
    const { grip, roll, weight, touch, flick } = curl;
    brush.copy(grip);
    whiskers.localToWorld(brush);
    actor.worldToLocal(brush);
    trace.setFromEuler(
      euler.set(-0.74 - 0.205 * roll, -1.32 + 0.215 * flick, 0.119 - 0.405 * roll + 0.108 * flick, "YXZ"),
    );
    brush.sub(pin.set(0, 0.209, 0.037).applyQuaternion(trace));
    toolHand(1, brush, trace, weight, 1 - touch, "pinch", Math.sin(Math.PI * weight) * 0.91);
  }
  const loose = v(),
    rel = q(),
    showPalm = q();
  function host(cue: Curtain, age: number) {
    for (const s of [-1, 1] as const) {
      const f = armBeat(cue, age, s);
      if (!f.weight) continue;
      hand.set(f.x, f.y, f.z);
      showPalm.setFromEuler(euler.set(f.pitch, f.yaw, f.roll, "YXZ"));
      if (f.brow) {
        loose.copy(hand).applyQuaternion(head.quaternion).add(head.position);
        hand.lerp(loose, f.brow);
        showPalm.premultiply(rel.identity().slerp(head.quaternion, f.brow));
      }
      showPalm.premultiply(body.quaternion);
      hand.applyQuaternion(body.quaternion).add(body.position);
      toolHand(s, hand, showPalm, f.weight, f.open, "resolve", Math.sin(f.weight * Math.PI) * 0.426);
    }
  }
  function coinHand(t: number, amount: number, isTouch: boolean) {
    const lower = ramp(t, 0.047, 0.89) * amount,
      arc = Math.sin(lower * Math.PI);
    const released = ramp(t, 0.927, 1.135);
    rest.copy(h.arm.quaternion);
    h.wrist.quaternion.slerp(id, lower);
    orient.copy(inv).multiply(pinch);
    h.arm.quaternion.slerp(orient, lower);
    shift.copy(h.grip.position).applyQuaternion(h.wrist.quaternion).add(h.wrist.position);
    aim.copy(shift).applyQuaternion(rest).add(h.arm.position);
    hand.copy(seat);
    hand.y += released * 0.155;
    hand.z -= released * 0.243;
    hand.x += released * 0.204;
    toBody(hand);
    aim.lerp(hand, lower);
    aim.x -= 0.271 * arc;
    aim.z += 0.432 * arc;
    h.arm.position.copy(aim).sub(shift.applyQuaternion(h.arm.quaternion));
    h.thumb.rotation.z += 0.214 * released * amount;
    h.thumb.rotation.y += 0.187 * released * amount;
    h.finger.rotation.z -= 0.18 * released * amount;
    h.finger.rotation.y -= 0.221 * released * amount;
    // Once seated, counter-rotate the moving hand to leave the coin fixed.
    if (!isTouch && lower > 0) {
      goal
        .copy(h.wrist.quaternion)
        .premultiply(h.arm.quaternion)
        .premultiply(body.quaternion)
        .invert()
        .multiply(seatQ);
      h.metal.quaternion.slerp(goal, lower);
    }
  }
  function mount(slide = 0) {
    aim.copy(seat);
    aim.x -= slide;
    actor.localToWorld(aim);
    h.metal.position.copy(h.grip.worldToLocal(aim));
    h.grip.getWorldQuaternion(orient).invert();
    actor.getWorldQuaternion(base);
    h.metal.quaternion.copy(orient).multiply(base).multiply(seatQ);
  }
  const tick = (
    time: number,
    prop: Prop | undefined,
    m: Steps,
    cue: Cue,
    coin: boolean,
    transfer = false,
  ) => {
    drives[0].load = drives[1].load = 0;
    h.grasp(1, 0);
    h.grasp(-1, 0);
    h.metal.visible = true;
    const selected = stage.lay(m, prop, time);
    depositing = coin && !!prop;
    const { t } = m;
    inv.copy(body.quaternion).invert();
    const resting = !coin || t >= 0.902;
    if (transfer || (coin && prop)) coinHand(t, 1, resting);
    let helmet = 0;
    if (m.tool && selected) {
      const carryNow = carry(m.tool, selected.node, m, cue, selected.sheath);
      const liveTime = cue.reading && m.tool !== "clap" ? cue.reading.pulse + 2.15 : m.age;
      selected.pose(liveTime, { ...cue, show: m.lift, holdingProp: m.closed > 0 });
      const { wear, handle, support, primary, second, assisted, open } = carryNow;
      helmet = wear;
      const spin = m.approach && Math.abs(m.wheel.delta) > 0.001 && m.elapsed < 3.41;
      if (spin) turnPlate(m, coin);
      const arrive = spin ? ramp(m.elapsed, 2.139, 3.319) : coin ? m.pick : ramp(t, 0.14, 1.757);
      const swing = Math.sin(arrive * Math.PI);
      pass.copy(handle);
      if (spin) {
        // Anticipate the docking station. Do not follow a distant prop
        // around the tray with an outstretched arm.
        pass.lerp(aim.set(-3.354, -3.509, 1.561), 1 - ramp(m.elapsed, 2.271, 2.966));
      } else if (!coin) {
        const ready = ramp(t, 0.185, 1.59);
        pass.x += 0.24 * (1 - ready);
        pass.z += 1.189 * (1 - ready);
      }
      toolHand(-1, pass, primary, arrive, open, m.tool, swing, spin);
      // Blend out of the walking counter-swing without a jump at lift-off.
      const counter = m.feet;
      h.fist.position.x +=
        0.193 * m.wheel.lean + 0.33 * m.wheel.along + 0.201 * counter + 0.169 * (m.riseL - m.riseR);
      h.fist.position.z += -0.264 * m.wheel.lean + 0.351 * m.riseL - 0.17 * m.riseR;
      h.fist.rotation.z += 0.127 * counter;

      if (assisted > 0) {
        if (m.tool === "kabuto" || m.tool === "oni") {
          // He can only catch the far edge once it is in front of his
          // chest. His near elbow lifts first, the free hand comes up
          // outside the shoulder plate, then closes on the moving rim.
          const meet = ramp(assisted, 0.196, 0.92);
          pass.set(1.307, -1.774, 2.095).applyQuaternion(body.quaternion).add(body.position);
          support.lerp(pass, 1 - meet);
          rel.setFromEuler(euler.set(-0.234, -0.638, -0.127, "YXZ")).premultiply(body.quaternion);
          second.slerp(rel, 1 - meet);
        }
        toolHand(
          1,
          support,
          second,
          assisted,
          1 - ramp(assisted, 0.48, 0.981),
          m.tool === "tea" ? "saucer" : m.tool === "scroll" ? "roll" : m.tool === "clap" ? "scroll" : m.tool,
          Math.sin(assisted * Math.PI) * 0.792,
        );
      }
    } else if (prop) {
      const focus = ramp(t, 1.136, 2.354);
      if (prop === "butterfly") {
        hand.set(-1.424 + 0.157 * cue.play, 0.046 + 0.113 * cue.play + 0.046 * Math.sin(m.age * 6.2), 1.719);
        orient.copy(inv).multiply(goal.setFromEuler(euler.set(0.063, 0.054, 0.107 * cue.play)));
        h.arm.quaternion.slerp(orient, focus);
        h.wrist.quaternion.slerp(id, focus);
        shift
          .copy(h.grip.position)
          .applyQuaternion(h.wrist.quaternion)
          .add(h.wrist.position)
          .applyQuaternion(h.arm.quaternion);
        h.arm.position.lerp(toBody(hand).sub(shift), focus);
      } else {
        h.arm.position.lerp(aim.set(-1.792, -3.106, 1.387), focus);
        turnHand(h.arm, orient.setFromEuler(euler.set(0.119, -0.53, -1.082)), focus, "palm", 0, depositing);
      }
    }
    if (prop === "beard") combBeard();
    else if (!prop && curl.weight > 0) twirlTip();
    // Landing and steam are sampled after the final hand and cup transforms.
    butterfly = prop === "butterfly" ? cue : undefined;
    return helmet;
  };
  let butterfly: Cue | undefined;
  function finish(m: Steps, coin: boolean, wings: number) {
    // Foreground parallax only on close-ups, after a tool has left
    // its shoe. The tray is stationary throughout all contact beats.
    const slide = wings * (1 - m.frame);
    if (!coin || m.t >= 0.902) mount(slide);
    if (butterfly) stage.fly(m.age, butterfly, h.finger);
    const { base, wheel } = stage.table;
    base.position.x = wheel.position.x = tableX - slide;
    for (const { node, key } of stage.items) if (key !== m.tool || m.t < m.contact) node.position.x -= slide;
    polish();
  }
  return { tick, stage, drives, host, finish };
}
