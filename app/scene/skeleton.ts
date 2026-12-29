import * as T from "three";
import { group, clamp } from "./form.ts";
import { spring } from "../../lib/gesture.ts";
import type { Act } from "../../lib/acting";
import type { Steps } from "../../lib/stagecraft";

const v = () => new T.Vector3();
const q = () => new T.Quaternion();
function bone(parent: T.Object3D, name: string, y = 0) {
  const b = new T.Bone();
  b.name = name;
  b.position.y = y;
  parent.add(b);
  return b;
}

type Frame = Pick<T.Object3D, "position" | "quaternion">;
type Arm = { s: number; upper: T.Group; fore: T.Group };
type Leg = { s: number; thigh: T.Group; shin: T.Group; foot: T.Group };
type Pace = { left: number; right: number; riseLeft: number; riseRight: number };
export type Impulse = {
  lead: number; // which hand is about to work, before the fingers move
  raise: number;
  breath: number;
  voice: number;
  shrug: number;
  lean: number;
  reset: boolean;
};

// The targets stay in chest (hands, head) or stage (sandals) space. Only
// the solved rotations go down the hierarchy. Length correction belongs
// on the garment, never on a parent of the fingers or the next joint.
function relative(out: T.Bone, parent: Frame, target: Frame) {
  out.quaternion.copy(parent.quaternion).invert();
  out.position.subVectors(target.position, parent.position).applyQuaternion(out.quaternion);
  out.quaternion.multiply(target.quaternion);
}
function segment(parent: T.Bone, name: string, target: T.Group) {
  const pivot = bone(parent, name);
  const skin = group(pivot);
  for (const piece of target.children.slice()) skin.add(piece);
  return {
    pivot,
    solve(from: Frame) {
      relative(pivot, from, target);
      skin.scale.copy(target.scale);
      skin.visible = target.visible;
    },
  };
}

const pelvisHeight = -3.64;
const lumbarHeight = -3.27;
const chestHeight = -2.57;
const neckHeight = -0.78;
const sideName = (s: number) => (s < 0 ? ".R" : ".L");

// Rigid armour and its hinges are bound separately. The front rim of
// each sode hangs off its clavicle, with a damped swing over the sleeve.
function shoulder(ribs: T.Group, arm: Arm, hand: T.Group, pad: T.Group) {
  const { s, upper, fore } = arm;
  const side = sideName(s);
  const joint = bone(ribs, "Clavicle" + side);
  const root = new T.Vector3(0.39 * s, -1.02, -0.065);
  const origin = new T.Vector3(1.49 * s, s < 0 ? -1.549 : -1.298, s < 0 ? -0.161 : -0.062);
  const offset = origin.clone().sub(root);
  const rest = pad.rotation.z;
  joint.add(pad);
  const seat = pad.position.sub(root).clone();
  const humerus = segment(joint, "UpperArm" + side, upper);
  const elbow = segment(humerus.pivot, "Forearm" + side, fore);
  const carpus = segment(elbow.pivot, "Hand" + side, hand);
  const elevate = spring(3.92, 0.84);
  const glide = spring(3.48, 0.88);
  const swing = spring(2.82, 0.69);
  const socket = origin.clone();
  const reach = v();
  let effort = 0,
    push = 0,
    swingBack = 0;
  return {
    joint,
    socket,
    get effort() {
      return effort;
    },
    get push() {
      return push;
    },
    get lag() {
      return swingBack;
    },
    place(palm: T.Vector3, cue: Impulse, act: Act, m: Steps, dt: number, reset: boolean) {
      const high = clamp((palm.y + 3.08) / 2.81);
      const cross = clamp((1.62 - palm.x * s) / 1.53);
      const out = clamp((palm.x * s - 1.88) * 0.86);
      const forward = clamp((palm.z - 1.11) / 1.38, -0.26, 1);
      const lead = clamp(s * cue.lead);
      const prepare = Math.max(lead, s < 0 ? act.right : act.left);
      effort = 0.8 * high + 0.2 * prepare;
      push = 0.6 * forward + 0.4 * cross;
      const rise = elevate(
        0.242 * high + 0.077 * out + 0.052 * prepare + 0.117 * cue.shrug - 0.048 * m.stoop,
        dt,
        reset,
      );
      const slide = glide(0.155 * forward + 0.192 * cross - 0.079 * out + 0.048 * lead, dt, reset);
      joint.position.copy(root);
      joint.position.y += 0.054 * cue.breath + 0.025 * cue.voice + 0.053 * cue.shrug + 0.052 * rise;
      joint.position.x += s * (0.057 * out - 0.075 * cross + 0.029 * high);
      joint.position.z += 0.23 * slide;
      joint.rotation.set(-0.063 * high, -s * slide, s * rise, "YXZ");
      socket.copy(offset).applyQuaternion(joint.quaternion).add(joint.position);
      // Reach past the habitual range with the shoulder blade, then
      // solve the elbow from the displaced socket, not the old origin.
      const distance = reach.subVectors(palm, socket).length();
      reach.multiplyScalar(clamp((distance - 2.456) * 0.642, 0, 0.443) / Math.max(distance, 0.001));
      joint.position.add(reach);
      socket.add(reach);
      const flare = 0.19 * out + 0.14 * high + 0.061 * act.spread + 0.093 * cross;
      const hang = swing(flare, dt, reset);
      swingBack = hang - flare;
      // As the elbow folds towards the face, the hanging plate rides
      // back over the deltoid. Leave the space in front for the gauntlet.
      const fold = high * clamp(1.38 - 0.74 * forward - 0.63 * out);
      pad.position.copy(seat);
      pad.position.x += s * 0.087 * fold;
      pad.position.z -= 0.271 * fold;
      pad.rotation.set(
        -0.072 * forward - 0.076 * m.stoop + 0.214 * fold,
        s * (0.53 * slide + 0.08 * out + 0.178 * fold),
        rest + s * (hang - 0.48 * rise),
        "YXZ",
      );
      return socket;
    },
    solve() {
      humerus.solve(joint);
      elbow.solve(upper);
      carpus.solve(fore);
    },
  };
}

export function skeleton(
  actor: T.Group,
  body: T.Group,
  head: T.Group,
  throat: T.Group,
  hands: T.Group[],
  pads: T.Group[],
  waist: T.Group,
  arms: Arm[],
  legs: Leg[],
) {
  const hips = bone(actor, "Hips", pelvisHeight);
  const spine = bone(hips, "Spine", lumbarHeight - pelvisHeight);
  const chest = bone(spine, "Chest", chestHeight - lumbarHeight);
  const ribs = group(chest, 0, -chestHeight, 0);
  const neck = bone(ribs, "Neck", neckHeight);
  neck.add(throat);
  throat.position.y = -neckHeight;
  const skull = segment(neck, "Head", head);
  hips.add(waist);
  waist.position.y = -pelvisHeight;
  const collars = arms.map((arm, i) =>
    shoulder(ribs, arm, hands[i], pads.find((p) => Math.sign(p.position.x) === arm.s)!),
  );
  const stanceLegs = legs.map(({ s, thigh, shin, foot }) => {
    const side = sideName(s);
    const femur = segment(hips, "Thigh" + side, thigh);
    const knee = segment(femur.pivot, "Shin" + side, shin);
    const ankle = segment(knee.pivot, "Foot" + side, foot);
    return () => {
      femur.solve(hips);
      knee.solve(thigh);
      ankle.solve(shin);
    };
  });
  // The head and wrists are IK targets. Keep their reference frames
  // intact for prop placement and transfer just the visible chest pieces.
  for (const part of body.children.slice()) {
    if (
      part !== head &&
      !hands.some((h) => h === part) &&
      !arms.some((a) => a.upper === part || a.fore === part)
    )
      ribs.add(part);
  }

  const yaw = spring(2.41, 0.81),
    roll = spring(2.27, 0.76);
  const shift = spring(1.69, 0.82),
    incline = spring(2.09, 0.78);
  const gather = spring(2.72, 0.74),
    breath = spring(1.79, 0.81);
  const angle = new T.Euler(0, 0, 0, "YXZ"),
    lumbar = q(),
    torso = q();
  const part = v();
  let balance = 0;
  function stance(dt: number, act: Act, m: Steps, pace: Pace, mark: number, signal: Impulse, quiet: boolean) {
    const reset = quiet || signal.reset;
    const [right, left] = collars;
    // A broad gesture starts at the hips. Its follow-through comes
    // from the previous pair of solved wrists so both hands can load
    // the same prop without introducing an IK feedback loop.
    const delta = reset ? 0 : left.effort - right.effort;
    const reach = reset ? 0 : left.push - right.push;
    const drag = reset ? 0 : (right.effort + left.effort) * 0.5;
    const support = m.riseL - m.riseR + pace.riseLeft - pace.riseRight;
    const transfer = quiet ? 0 : 0.43 * signal.lead + 0.57 * delta;
    const step = pace.right - pace.left;
    const load = shift(transfer + 0.57 * act.weight + 0.33 * signal.lean, dt, reset);
    const activity = gather(0.57 * signal.raise + 0.43 * drag, dt, reset);
    const breathIn = breath(quiet ? 0 : signal.breath + 0.34 * signal.voice, dt, reset);
    const brace = 1 - 0.72 * Math.max(m.stoop, m.wheel.lean);
    const twist = yaw((-0.125 * transfer - 0.097 * reach - 0.044 * signal.lean) * brace, dt, reset);
    const tilt = roll((0.075 * transfer + 0.026 * signal.lean) * brace, dt, reset);
    const pitch = incline(
      (0.056 * signal.lean - 0.057 * activity - 0.023 * breathIn + 0.036 * signal.voice + 0.072 * act.open) *
        brace,
      dt,
      reset,
    );
    const bow = act.bow + m.bend;
    const turn = body.rotation.y + act.turn * 0.64 + m.turn + 0.034 * step;
    const slope = body.rotation.z + 0.028 * act.weight + m.slant + 0.045 * (m.riseL - m.riseR);
    const sink = 0.174 * act.bend + 0.202 * m.stoop + m.bounce + 0.091 * (pace.riseLeft + pace.riseRight);
    hips.position.set(
      body.position.x +
        m.bodyX +
        mark +
        0.224 * act.weight +
        0.141 * load +
        0.091 * support +
        0.061 * act.step,
      pelvisHeight - sink + 0.37 * body.position.y - 0.042 * Math.abs(load),
      body.position.z * 0.45 + m.bodyZ - 0.068 * activity,
    );
    hips.rotation.set(
      0.49 * bow - 0.147 * pitch,
      0.53 * turn - 0.29 * twist + 0.066 * support,
      0.32 * slope - 0.4 * tilt - 0.067 * support,
      "YXZ",
    );
    lumbar.setFromEuler(
      angle.set(
        0.79 * bow + 0.36 * pitch,
        0.76 * turn + 0.29 * twist,
        0.73 * slope + 0.32 * tilt - 0.028 * support,
      ),
    );
    torso.setFromEuler(angle.set(bow + pitch, turn + twist, slope + tilt));
    spine.quaternion.copy(hips.quaternion).invert().multiply(lumbar);
    chest.quaternion.copy(lumbar).invert().multiply(torso);
    chest.position.y =
      chestHeight - lumbarHeight + 0.63 * body.position.y + 0.046 * breathIn + 0.067 * activity;
    chest.position.z = body.position.z * 0.55 + 0.035 * breathIn;
    // Forward kinematics in actor space, independent of camera scale.
    body.position
      .copy(hips.position)
      .add(part.copy(spine.position).applyQuaternion(hips.quaternion))
      .add(part.copy(chest.position).applyQuaternion(lumbar))
      .add(part.copy(ribs.position).applyQuaternion(torso));
    body.rotation.order = "YXZ";
    body.quaternion.copy(torso);
    balance = twist;
  }
  function look() {
    // At the base of the neck the cervical joint absorbs torso rotation.
    // The upper joint carries the remaining gaze and nod.
    neck.rotation.set(
      0.34 * head.rotation.x,
      0.33 * head.rotation.y - 0.27 * balance,
      0.38 * head.rotation.z,
      "YXZ",
    );
    skull.solve(neck);
  }
  return {
    hips,
    spine,
    chest,
    neck,
    collars,
    stance,
    look,
    get compensation() {
      return 0.68 * balance;
    },
    plant() {
      for (const solve of stanceLegs) solve();
    },
  };
}
