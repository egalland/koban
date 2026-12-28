import * as T from "three";
import { type flourishAt } from "../../lib/acting";
import { clamp } from "./form";
type Strike = ReturnType<typeof flourishAt>;

// Express targets at the wrist, in the same frame as the elbow solver.
// A touch to the brow follows the skull while a hand on the sash travels
// with his waist. The fingers and the two sleeves keep moving independently.
export function accents(
  head: T.Group,
  arm: T.Group,
  wrist: T.Group,
  thumb: T.Group,
  finger: T.Group,
  fist: T.Group,
  cuff: T.Vector3,
  free: T.Vector3,
  spread: (r: number, l: number, one?: number, two?: number) => void,
) {
  const neutral = new T.Quaternion(),
    q = new T.Quaternion(),
    euler = new T.Euler();
  const anchor = new T.Vector3(),
    shift = new T.Vector3();
  function reach(
    bone: T.Group,
    w: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    face = false,
  ) {
    q.setFromEuler(euler.set(rx, ry, rz));
    anchor.set(x, y, z);
    if (face) {
      anchor.applyQuaternion(head.quaternion).add(head.position);
      q.premultiply(head.quaternion);
    }
    shift
      .copy(bone === arm ? cuff : free)
      .multiply(bone.scale)
      .applyQuaternion(q);
    bone.position.lerp(anchor.sub(shift), w);
    bone.quaternion.slerp(q, w);
  }
  return (strike: Strike, right: number, left: number) => {
    if (!strike) {
      spread(right, left);
      return;
    }
    const { kind, strength: w, sweep: u, beat: t, side } = strike;
    const drift = 0.022 * Math.sin(t * 7.23);
    let r = right,
      l = left,
      one = 0,
      two = 0;
    const cradle = () => {
      reach(fist, w, 1.304, -2.36 + drift, 1.403, 0.064, -0.238, 0.802);
      l = 0.81;
    };
    switch (kind) {
      case "last":
      case "double":
      case "escape": {
        const twoFingers = kind === "double",
          flying = kind === "escape";
        reach(
          arm,
          w,
          -1.455 + drift + (flying ? 0.43 - 0.639 * u : 0),
          -1.09 - 0.106 * u + (twoFingers ? 0.295 : 0),
          1.398,
          0.046,
          -0.179,
          0.388 + drift + side * 0.063,
        );
        finger.rotation.z += w * (twoFingers ? 0.09 : 0.039);
        thumb.rotation.z += w * 0.275;
        thumb.rotation.y += w * 0.08;
        one = w;
        two = twoFingers ? w : 0;
        r = 0.07;
        if (kind === "last") cradle();
        break;
      }
      case "heavy":
      case "snatch": {
        const wipe = kind === "snatch";
        const k = wipe ? 0.38 - 0.96 * u : 0;
        reach(
          arm,
          w,
          -1.273 + k,
          0.071 + (wipe ? 0.38 : 0.026) + drift,
          1.169,
          0.054,
          0.051,
          wipe ? -1.061 : -0.811,
          true,
        );
        reach(fist, 0.76 * w, 1.8, -3.38, 1.119, 0.05, -0.216, 1.826);
        r = 0.968;
        l = 0.298;
        break;
      }
      case "bust":
        // Shield his eyes, then scan both sides of the tray.
        reach(arm, w, -1.089, 0.78 + drift, 1.098, -0.373, -0.056, -0.957, true);
        reach(fist, w, 2.079, -2.971, 1.126, 0.21, -0.37, 1.153);
        r = 1;
        l = 0.338;
        break;
      case "guard":
        reach(arm, w, -1.334, -2.614, 1.686, 0.057, -0.22, -0.949);
        reach(fist, w, 1.117, -2.089, 1.304, 0.241, -0.251, 0.932);
        r = 0.79;
        l = 0.76;
        break;
      case "saved":
      case "win":
        cradle();
        reach(arm, w, -1.837, -3.267 + drift, 1.19, -0.126, -0.142, -1.321);
        r = 0.27;
        break;
      case "clean":
      case "jackpot": {
        const high = kind === "jackpot" ? 1 : 0.39;
        const kick = Math.sin(t * 10.91) * 0.096 * high;
        reach(arm, w, -2.287 - 0.078 * side, -0.46 + high * 0.517 + kick, 1.1, 0.143, -0.161, 0.701 + drift);
        reach(
          fist,
          w,
          2.271 - 0.078 * side,
          -0.489 + 0.598 * high - kick,
          1.028,
          0.116,
          0.19,
          -0.823 + drift,
        );
        r = l = 1;
        break;
      }
      case "chain":
      case "duet": {
        // Draw the two hands in together, just ahead of the bow.
        const height = kind === "chain" ? 0.528 : 0;
        reach(arm, w, -1.164, -2.713 + height + drift, 1.62, -0.13, -0.049, -0.884);
        reach(fist, w, 1.091, -2.435 + height, 1.282, 0.104, -0.091, 0.794);
        r = 0.68;
        l = 0.45;
        break;
      }
      case "team":
      case "half": {
        const salute = kind === "team";
        const weigh = salute ? 0.173 * side * Math.cos(4.942 * t) : 0.39 * Math.sin(6.182 * t);
        const space = salute ? 2.36 : 2.06;
        reach(arm, w, -space, -1.88 + weigh, 1.51, 0.06, -0.097, 0.857 + 0.114 * side);
        reach(fist, w, space, -1.86 - weigh, 1.481, 0.091, 0.112, -0.94 + 0.108 * side);
        r = l = 0.988;
        break;
      }
      case "tardy":
        reach(fist, w, 1.04, -2.136, 1.619, 0.09, 0.071, 1.168);
        reach(arm, w, -0.977, -1.801, 1.993, 0.067, -0.12, -1.512 + 0.052 * Math.sin(13 * t));
        r = 0.115;
        l = 0.829;
        one = w;
        break;
    }
    wrist.quaternion.slerp(neutral, w);
    spread(clamp(right + (r - right) * w), clamp(left + (l - left) * w), one, two);
  };
}
