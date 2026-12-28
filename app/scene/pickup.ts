import * as T from "three";
import { holdCentre, deepGrip, wristBasis } from "./prehension";
import { seat, type Cue } from "./regalia";
import { delivery } from "./delivery";
import { accessories } from "./accessories";
import type { Fabrics } from "./tailor";
import { ramp, type Steps } from "../../lib/stagecraft";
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
  cuff: T.Vector3;
  fist: T.Group;
  palm: T.Group;
  free: T.Vector3;
  knuckle: T.Group;
  thenar: T.Group;
  grasp: (s: 1 | -1, blend: number, open?: number, wide?: number) => void;
};

export function business(actor: T.Group, head: T.Group, h: PlayersHands, kit: Fabrics) {
  const body = h.arm.parent!;
  const stage = accessories(actor, kit),
    carry = delivery(actor, head);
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
  const pinch = q().setFromEuler(new T.Euler(0.114, 0.706, 2.71, "YXZ"));
  function toBody(to: T.Vector3) {
    return to.sub(body.position).applyQuaternion(inv);
  }
  // Choose a wrist direction from a virtual elbow, then let the sleeve
  // solver finish at the heel of the hand. This shares the bend between
  // the elbow and the wrist, including with a tool held close to the eye.
  const reach = v(),
    pole = v(),
    normal = v(),
    axis = v(),
    shoulder = v(),
    guide = v();
  const adjustment = q(),
    around = q(),
    through = q(),
    middle = q();
  function comfort(side: number, position: T.Vector3, angle: T.Quaternion, wide: number, influence: number) {
    const a = 1.475,
      b = 1.461 + 0.831 + wide * deepGrip;
    shoulder.set(side * 1.49, side < 0 ? -1.549 : -1.298, side < 0 ? -0.161 : -0.062);
    reach.copy(position).sub(body.position).applyQuaternion(inv).sub(shoulder);
    const length = Math.max(0.31, reach.length());
    reach.normalize();
    const high = Math.max(0, Math.min(1, (position.y + 3.173) * 0.571));
    pole.set(side * (0.91 - 0.269 * high), -0.786 - 0.574 * high, -0.352);
    normal.copy(pole).addScaledVector(reach, -pole.dot(reach));
    const along = Math.max(-a, Math.min(a, (length * length + a * a - b * b) / (2 * length)));
    const away = Math.sqrt(Math.max(0, a * a - along * along));
    guide
      .copy(reach)
      .multiplyScalar(length - along)
      .addScaledVector(normal.normalize(), -away)
      .normalize()
      .applyQuaternion(body.quaternion);
    axis.copy(holdCentre);
    if (side === 1) axis.x *= -1;
    axis.z += wide * deepGrip;
    axis.normalize().applyQuaternion(angle);
    adjustment.setFromUnitVectors(axis, guide);
    const gap = axis.angleTo(guide);
    const part = Math.min(0.87, Math.max(0, 1 - 0.379 / Math.max(0.001, gap)));
    around.identity().slerp(adjustment, part * influence);
    return through.copy(angle).premultiply(around);
  }
  function toolHand(
    s: 1 | -1,
    mark: T.Vector3,
    angle: T.Quaternion,
    amount: number,
    open: number,
    wide: number,
    travel: number,
    relax: number,
  ) {
    if (!amount) return;
    const near = s === -1;
    const bone = near ? h.arm : h.fist;
    angle = comfort(s, mark, angle, wide, relax);
    // Solve the wrist from the centre of the object instead of placing
    // the object's origin on a loosely animated fingertip.
    local.copy(holdCentre);
    if (!near) local.x *= -1;
    local.z += wide * deepGrip;
    local.applyQuaternion(angle);
    cuff.copy(mark).sub(local);
    if (open) {
      shift.set(0, 0.039, -0.111).multiplyScalar(open).applyQuaternion(angle);
      cuff.add(shift);
    }
    toBody(cuff);
    // Arc the elbow clear of the sash during the approach.
    cuff.z += travel * 0.617;
    cuff.x += travel * s * 0.246;
    cuff.y += travel * 0.423;
    const ref = near ? h.cuff : h.free;
    centre.copy(ref).multiply(bone.scale).applyQuaternion(bone.quaternion).add(bone.position);
    orient
      .copy(inv)
      .multiply(angle)
      .multiply(near ? right : left);
    // Guide the palm through a forward-facing waypoint. A plain shortest
    // turn would put the fingers through the cuff at half extension.
    middle.setFromEuler(euler.set(-0.586, near ? 0.317 : -0.317, 0.012, "YXZ"));
    middle.premultiply(inv).multiply(near ? right : left);
    // A spherical quadratic curve keeps angular velocity continuous.
    // 'amount' already includes the acceleration and deceleration.
    bone.quaternion.slerp(middle, amount);
    middle.slerp(orient, amount);
    bone.quaternion.slerp(middle, amount);
    centre.lerp(cuff, amount);
    centre.z += 0.366 * travel;
    centre.x += 0.152 * s * travel;
    shift.copy(ref).multiply(bone.scale).applyQuaternion(bone.quaternion);
    bone.position.copy(centre).sub(shift);
    h.grasp(s, amount, open, wide);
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
  function mount() {
    actor.localToWorld(aim.copy(seat));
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
    h.grasp(1, 0);
    h.grasp(-1, 0);
    h.metal.visible = true;
    const selected = stage.lay(m, prop, time);
    const { t } = m;
    inv.copy(body.quaternion).invert();
    const resting = !coin || t >= 0.902;
    if (transfer || (coin && prop)) coinHand(t, 1, resting);
    let helmet = 0;
    if (m.tool && selected) {
      const carryNow = carry(m.tool, selected.node, m, cue);
      selected.pose(m.age, { ...cue, show: m.lift, holdingProp: m.closed > 0 });
      const { wear, handle, support, primary, second, assisted, broad, open } = carryNow;
      helmet = wear;
      const arrive = coin ? m.pick : ramp(t, 0.14, 1.757);
      const ready = ramp(t, 0.185, 1.59);
      const swing = Math.sin((coin ? m.pick : arrive) * Math.PI);
      // He looks down and offers an open hand before enclosing a handle.
      pass.copy(handle);
      if (!coin) {
        pass.x += 0.24 * (1 - ready);
        pass.z += 1.189 * (1 - ready);
      }
      const soften =
        m.tool === "tea"
          ? 0.273
          : m.tool === "oni" || m.tool === "kabuto"
            ? 0.348
            : m.tool === "katana"
              ? 0.652
              : 0.833;
      toolHand(-1, pass, primary, arrive, open, broad, swing, soften);
      // Blend out of the walking counter-swing without a jump at lift-off.
      const counter = m.feet;
      h.fist.position.x += 0.201 * counter + 0.169 * (m.riseL - m.riseR);
      h.fist.position.z += 0.351 * m.riseL - 0.17 * m.riseR;
      h.fist.rotation.z += 0.127 * counter;

      if (assisted > 0) {
        toolHand(
          1,
          support,
          second,
          assisted,
          1 - ramp(assisted, 0.51, 1) * (m.tool === "tea" ? 0.212 : 1),
          m.tool === "tea" ? 0 : broad,
          Math.sin(assisted * Math.PI) * 0.861,
          m.tool === "tea" ? 0.132 : 0.562,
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
        h.arm.quaternion.slerp(orient.setFromEuler(euler.set(-0.102, -0.198, -1.082)), focus);
      }
    }
    // Landing and steam are sampled after the final hand and cup transforms.
    if (prop === "butterfly") stage.fly(m.age, cue, h.finger);
    if (resting) mount();
    return helmet;
  };
  return { tick, stage };
}
