import { batch } from "./form";
import { masks } from "./headgear";
import type { Fabrics } from "./tailor";
import * as T from "three";
import { clamp } from "./form";
import { accessories, seat } from "./accessories";
import { front } from "./complexion";
import { blocking, type Prop } from "../../lib/interlude";

// The gaze anticipates the hand at the stand. Each prop has its own beats
// and uses a different part of the rig. Props are only raised after
// he has taken his fingers away from the kōban.
export function expression(prop: Prop | undefined, age: number) {
  const cue = blocking(age);
  const { focus, show, play, elapsed, lower } = cue;
  const pulse = Math.sin(elapsed * 6.2),
    flutter = Math.sin(elapsed * 8.15);
  const gesture = (p: Prop) => (prop === p ? play : 0);
  const cup = gesture("tea"),
    stroke = gesture("beard"),
    glass = gesture("lens"),
    drum = gesture("drum"),
    fan = gesture("fan"),
    picture = gesture("scroll"),
    flap = gesture("butterfly"),
    clap = gesture("clap");
  const snap = clap * clamp(1 - Math.abs(elapsed - 1.11) * 4.84);
  const follow = prop === "butterfly" ? clamp((age - 4.02) * 1.25) * clamp((5.68 - age) * 1.68) : 0;
  const signal = prop === "butterfly" ? clamp((age - 1.11) * 2.56) * clamp((2.61 - age) * 2.44) : 0;
  const lift = show - play;
  const draw = clamp((elapsed - 0.864) / 1.041);
  const comb = draw * draw * (3 - 2 * draw);
  const hold = stroke * clamp((elapsed - 0.66) / 0.38) * clamp((2.26 - elapsed) / 0.44);
  return {
    cue,
    cup,
    stroke,
    comb,
    hold,
    glass,
    drum,
    fan,
    picture,
    flap,
    clap,
    snap,
    yaw:
      0.317 * (gesture("oni") + gesture("kabuto")) -
      0.246 * gesture("katana") -
      0.281 * gesture("kunai") +
      -focus * 0.321 -
      0.171 * lift -
      0.318 * picture +
      0.336 * glass -
      0.144 * cup +
      0.195 * stroke -
      0.323 * flap -
      0.265 * signal +
      0.831 * follow -
      0.11 * clap,
    pitch:
      0.253 * gesture("kabuto") +
      0.115 * gesture("oni") -
      0.117 * gesture("katana") +
      0.073 * gesture("kunai") * pulse +
      focus * 0.436 +
      0.117 * lift +
      0.227 * picture +
      (0.023 + 0.131 * comb) * stroke -
      0.042 * glass -
      (0.312 + 0.043 * Math.sin(9.27 * elapsed)) * cup -
      0.091 * fan -
      0.179 * signal -
      0.208 * follow +
      0.124 * snap +
      0.076 * drum * pulse,
    tilt:
      -0.109 * focus -
      0.139 * glass -
      0.144 * stroke +
      0.085 * flap +
      0.062 * fan * flutter -
      0.077 * drum * pulse -
      0.148 * follow +
      0.091 * picture,
    gazeX: -0.065 * focus - 0.049 * show + 0.054 * glass + 0.123 * follow - 0.032 * signal,
    gazeY: -0.068 * focus - 0.057 * picture + 0.059 * signal + 0.064 * follow + 0.029 * flap,
    raised: 0.033 * show + 0.067 * glass + 0.045 * flap + 0.117 * follow + 0.051 * snap,
    shut: 0.968 * cup + 0.297 * fan + (0.158 + 0.224 * hold) * stroke + 0.869 * snap,
    wind: fan * (0.67 + 0.78 * flutter),
    lean: -0.13 * lower - 0.138 * focus + 0.191 * glass + 0.041 * drum * pulse,
    lift: show + focus,
  };
}

// A single, continuous kinematic chain. Move the actual grip origin to
// its target in stage space, independently of breathing and shoulder roll.
export function pantomime(
  actor: T.Group,
  head: T.Group,
  arm: T.Group,
  wrist: T.Group,
  grip: T.Group,
  metal: T.Group,
  thumb: T.Group,
  finger: T.Group,
  kit: Fabrics,
  bun: T.Group,
  ties: T.Group,
  cap: T.Group,
  breeze: T.Group,
  handle?: T.Group,
) {
  const hats = masks(actor, head, kit);
  for (const h of hats.hats) batch(h.root);
  const props = accessories(actor, grip, finger);
  const offset = new T.Vector3(),
    target = new T.Vector3(),
    held = new T.Vector3(),
    mark = new T.Vector3();
  const axis = new T.Quaternion(),
    zero = new T.Quaternion(),
    tilt = new T.Quaternion().setFromEuler(new T.Euler(-0.086, -0.072, -0.018));
  const eye = new T.Vector3(-0.362, 0.043, front(-0.362, 0.043) + 0.086);
  const lip = new T.Vector3(0, -0.418, front(0, -0.418));
  return (prop: Prop | undefined, age: number, action: ReturnType<typeof expression>, lobby = true) => {
    const { cue, cup, glass } = action;
    const { elapsed, lower, show, play, retreat, release, holdingProp, placed } = cue;
    const wear = hats.dress(prop, age, cue, held);
    const tuck = clamp((wear - 0.294) * 1.62);
    cap.scale.set(1 - 0.036 * tuck, 1 - 0.112 * tuck, 1 - 0.086 * tuck);
    bun.visible = ties.visible = wear < 0.789;
    breeze.scale.set(1 - 0.731 * tuck, 1 - 0.347 * tuck, 1 - 0.178 * tuck);
    if (handle) handle.visible = prop !== "katana" || !holdingProp || show < 0.21;
    if (prop) {
      const shake = Math.sin(elapsed * 6.2),
        idle = Math.cos(elapsed * 4.613);
      let turn = 0.021 * idle + (0.041 - 0.061 * play);
      let spread = 0.047,
        depth = 0.006;
      if (prop !== "oni" && prop !== "kabuto") held.set(-1.583, -0.265 + 0.039 * shake, 1.67);
      switch (prop) {
        case "katana":
          held.set(-1.228 - 0.216 * play, -1.067 + 0.095 * idle, 1.51);
          turn = 0.018 * shake;
          spread = -0.076;
          depth = -0.133;
          break;
        case "kunai":
          held.set(-1.672 - 0.274 * play, 0.091 * idle, 1.767);
          turn = -0.094 * shake;
          depth = 0.069;
          spread = 0.075;
          break;
        case "kabuto":
        case "oni":
          spread = 0.101;
          depth = 0.064;
          break;
        case "tea":
          head.localToWorld(mark.copy(lip));
          actor.worldToLocal(mark);
          mark.x -= 0.233;
          mark.y -= 0.318 + 0.026 * Math.sin(9.27 * elapsed);
          mark.z = 1.99;
          held.set(-1.406, -0.431 + 0.032 * idle, 1.83).lerp(mark, cup);
          turn = -0.105 * play;
          depth = 0.101;
          spread = 0.132;
          break;
        case "lens":
          head.localToWorld(mark.copy(eye));
          actor.worldToLocal(mark);
          turn = (-0.394 + 0.087 * Math.sin(elapsed * 5.17)) * play;
          // The centre of the lens is .717 units above the grip.
          mark.x += 0.072 * Math.cos(turn) + 0.717 * Math.sin(turn);
          mark.y += 0.072 * Math.sin(turn) - 0.717 * Math.cos(turn);
          mark.z += 0.254;
          held.set(-1.421, -0.543, 1.671).lerp(mark, glass);
          break;
        case "butterfly":
          held.set(-1.482 + 0.123 * play, -0.179 + 0.348 * play + 0.056 * shake, 1.79);
          turn = 0.095 * play;
          spread = 0.123;
          depth = 0.082;
          break;
        case "drum":
          held.set(-1.413, -0.609 + 0.106 * shake, 1.611);
          turn = 0.107 * Math.cos(elapsed * 6.2);
          break;
        case "scroll":
          held.set(-1.877 + 0.063 * idle, -0.016 + 0.049 * shake, 1.867);
          turn = 0.086 * idle;
          break;
        case "fan":
          held.set(-1.468, -0.561 + 0.092 * shake, 1.76 + 0.127 * Math.sin(elapsed * 8.15));
          turn = -0.04 + 0.123 * Math.sin(elapsed * 8.15);
          break;
        case "clap":
          held.set(-1.743, -0.127 + 0.025 * shake - 0.108 * action.snap, 1.688);
          turn = -0.046 + 0.05 * idle;
          break;
        case "beard":
          held.set(-2.446, -3.884, 1);
          break;
      }
      wrist.quaternion.slerp(zero, lower);
      arm.quaternion.slerp(zero, lower);
      wrist.rotation.z += turn * show;
      thumb.rotation.z *= 1 - lower;
      thumb.rotation.y *= 1 - lower;
      finger.rotation.z *= 1 - lower;
      finger.rotation.y *= 1 - lower;
      wrist.rotation.y += 0.084 * shake * show * (1 - glass);
      const open = holdingProp ? spread : 0.211 * release;
      thumb.rotation.z += open * 0.94;
      thumb.rotation.y += open * 0.831;
      finger.rotation.z += holdingProp ? depth : -0.164 * release;
      finger.rotation.y -= open * 1.135;
      target.copy(seat);
      target.x -= 0.258 * release + 0.17 * retreat;
      target.y += 0.076 * release - 2.57 * retreat;
      target.z += 0.161 * release - 0.79 * retreat;
      // In a round the hand travels directly to the accessory rack.
      if (!lobby) target.set(-1.811, -2.636 - 0.285 * retreat, 1.255);
      if (prop === "beard") held.set(-1.592, -2.66, 1.24);
      target.lerp(held, show);
      actor.localToWorld(target);
      arm.parent!.worldToLocal(target);
      grip.getWorldPosition(offset);
      arm.worldToLocal(offset).applyQuaternion(arm.quaternion);
      arm.position.lerp(target.sub(offset), lower);
      if (placed) {
        // Keep the metal fixed in the two brass claws, also during laughter.
        actor.localToWorld(target.copy(seat));
        metal.position.copy(grip.worldToLocal(target));
        grip.getWorldQuaternion(axis).invert();
        actor.getWorldQuaternion(metal.quaternion).multiply(tilt).premultiply(axis);
      } else {
        metal.quaternion.slerp(tilt, lower);
      }
    }
    props(prop, age, cue, lobby);
  };
}
