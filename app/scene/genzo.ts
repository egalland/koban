import * as T from "three";
import { group, clamp, batch } from "./form";
import { complexion } from "./complexion";
import { eye, mouth } from "./expression";
import { mane } from "./mane";
import { armor } from "./yoroi";
export type Expression = {
  pose: number;
  talking: boolean;
  mood: number;
  tx: number;
  ty: number;
  quiet: boolean;
  phase: string;
};
const phonemes = [
  [0.315, 1.086],
  [0.081, 0.991],
  [1.21, 0.95],
  [0.94, 0.681],
  [0.479, 1.173],
  [0.74, 1],
  [0.298, 0.976],
  [0.473, 0.921],
  [0.572, 0.643],
];
// Collapse the static details (e.g. the tassels on the knot, the lacing
// on each shoulder) under their nearest moving joint before batching.
function bind(parent: T.Object3D, bones: Set<T.Object3D>) {
  for (const node of parent.children.slice()) {
    if (!(node instanceof T.Group)) continue;
    bind(node, bones);
    if (bones.has(node)) continue;
    node.updateMatrix();
    for (const child of node.children.slice()) {
      child.applyMatrix4(node.matrix);
      parent.add(child);
    }
    parent.remove(node);
  }
}
export function genzo(p: T.Object3D, compact = false) {
  const actor = group(p);
  actor.userData.compact = compact;
  const body = group(actor);
  const head = group(body, 0.114, 0.072, 0.022);
  head.rotation.set(-0.164, -0.46, 0.241, "ZXY");
  head.scale.set(1.026, 0.993, 1.012);
  complexion(head);
  const eyes = [eye(head, -1), eye(head, 1)];
  const { brows, breeze, ties, jaw, goatee, whiskers } = mane(head);
  goatee.scale.y = 0.974;
  const lips = mouth(head);
  const { fan, arm } = armor(body);
  bind(actor, new Set([body, head, arm, fan, ...brows, breeze, ties, whiskers, jaw, goatee]));
  batch(actor);
  let now = 0,
    motion = 0,
    height = 0.315,
    width = 1.086,
    cycle = 2.67,
    blinking = -1,
    focus = 0,
    oldPhase = "",
    age = 0;
  const run = (time: number, state: Expression) => {
    const dt = Math.min(0.09, Math.max(0, time - now));
    now = time;
    if (state.phase !== oldPhase) {
      age = time;
      oldPhase = state.phase;
    }
    const { quiet, talking, pose, tx, ty, mood } = state;
    const mix = (a: number, b: number, s: number) => (quiet ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
    const [open, wide] = phonemes[pose] || phonemes[0];
    height = mix(height, open, 27);
    width = mix(width, wide, 28);
    motion = mix(motion, talking && !quiet ? 1 : 0, 9);
    focus = mix(focus, mood, 4);
    const t = quiet ? 0 : time,
      beat = motion * Math.sin(t * 5.89),
      tick = time - age;
    const nod = quiet ? 0 : (1 - Math.exp(-tick * 7)) * Math.exp(-tick * 1.47) * Math.sin(tick * 6.4);
    const loss = quiet || mood >= 0 ? 0 : clamp(tick * 4) * Math.exp(-tick * 0.934) * Math.sin(tick * 8.01);
    const flourish = quiet
      ? 0
      : mood > 0
        ? clamp(tick * 3) * Math.exp(-tick * 0.9)
        : state.phase === "bet"
          ? nod * 0.63
          : 0;
    const turn = quiet ? 0 : Math.sin(t * 0.782) * 0.036 + tx * 0.146 + loss * 0.279;
    body.position.y = quiet ? 0 : 0.026 * Math.sin(t * 2.35);
    body.rotation.z = 0.011 * Math.sin(t * 1.26);
    head.rotation.y = mix(head.rotation.y, -0.405 - 0.106 * focus + 0.108 * motion + turn + 0.04 * beat, 5);
    head.rotation.x = mix(
      head.rotation.x,
      -0.132 +
        (quiet ? 0 : ty * 0.078) +
        beat * 0.033 +
        nod * 0.166 -
        0.069 * focus +
        0.016 * Math.sin(t * 1.28),
      7,
    );
    head.rotation.z = mix(
      head.rotation.z,
      0.17 + 0.037 * Math.sin(t * 0.889) + 0.028 * beat + focus * 0.113 - 0.069 * motion,
      5,
    );
    const gust = Math.sin(t * 1.918) + 0.39 * Math.sin(t * 3.149);
    ties.rotation.z = -0.048 + 0.036 * Math.sin(t * 2.84) + 0.039 * beat + 0.017 * gust;
    breeze.rotation.z = 0.041 * gust + 0.039 * nod;
    breeze.rotation.y = 0.037 * Math.sin(t * 1.236) + 0.028 * beat;
    lips(height, width, focus);
    whiskers.position.y = -0.322 + (height - 0.315) * 0.024;
    whiskers.rotation.z = beat * 0.021;
    jaw.position.y = -0.683 - (height - 0.315) * 0.097;
    goatee.rotation.x = mix(goatee.rotation.x, -0.031 * (height - 0.315) - 0.055 * nod - 0.023 * beat, 7);
    goatee.rotation.z = mix(goatee.rotation.z, turn * 0.28 + beat * 0.02 + 0.026 * Math.sin(t * 1.37), 4);
    if (t > cycle) {
      blinking = t;
      cycle = t + 2.291 + Math.sin(t * 3.118) * 0.927;
    }
    const blink = quiet ? 0 : Math.pow(clamp(1 - Math.abs(t - blinking - 0.084) / 0.106), 0.71);
    for (const [i, look] of eyes.entries()) {
      const s = i ? 1 : -1;
      look(
        (1 - blink) * clamp(0.956 - 0.164 * focus + 0.096 * beat + 0.063 * nod, 0.694, 1.08),
        -0.079 * head.rotation.y + (quiet ? 0 : tx * 0.038),
        0.056 * head.rotation.x + (quiet ? 0 : -ty * 0.021) + 0.004 * Math.sin(t * 0.811),
      );
      const brow = brows[i];
      brow.position.y =
        0.23 +
        s * 0.024 +
        0.009 * Math.sin(t * 1.391 + s) +
        beat * 0.022 +
        (height - 0.315) * 0.019 +
        nod * (s === 1 ? 0.107 : 0.027) +
        0.029 * clamp(-focus);
      brow.rotation.z =
        s * (-0.063 + 0.16 * focus + 0.062 * motion - 0.165 * clamp(-focus) + 0.018 * Math.sin(t * 2.37));
    }
    arm.rotation.z = flourish * 0.196;
    fan.rotation.z =
      0.394 + flourish * 0.609 + beat * 0.094 + nod * 0.46 + focus * 0.172 + 0.033 * Math.sin(t * 1.067);
    arm.position.y = -1.876 + beat * 0.047 + nod * 0.11 + motion * 0.146 + focus * 0.18 + flourish * 0.517;
  };
  return { actor, run };
}
