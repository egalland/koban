import * as T from "three";
import { clamp } from "./form";
import {
  ramp,
  bridge,
  scrollFrame,
  swordFrame,
  drawAngle,
  slateFrame,
  type Steps,
  type Tool,
} from "../../lib/stagecraft";
import type { Cue } from "./regalia";
import { front } from "./complexion";

// Choreograph the solid, then solve the two arms from its handles. The
// transfer curve has zero velocity at the instant a prop meets its shoe.
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const q = () => new T.Quaternion();
export function delivery(actor: T.Group, head: T.Group) {
  const axis = v(),
    pole = v(),
    align = q();
  const begin = v(),
    end = v(),
    local = v(),
    face = v();
  const tube = q(),
    mouth = v(),
    cut = q();
  const source = q(),
    final = q(),
    headAngle = q(),
    tmp = q(),
    inv = q(),
    euler = new T.Euler();
  const eye = v(-0.362, 0.043, front(-0.362, 0.043) + 0.086);
  const lip = v(0, -0.418, front(0, -0.418));
  const handle = v(),
    support = v(),
    primary = q(),
    second = q();
  const angles = (x: number, y: number, z: number) => final.setFromEuler(euler.set(x, y, z, "YXZ"));
  function inHead(to: T.Vector3) {
    head.localToWorld(to);
    actor.worldToLocal(to);
    return to;
  }
  function relative(to: T.Vector3, item: T.Group, x: number, y: number, z: number) {
    return to.set(x, y, z).multiply(item.scale).applyQuaternion(item.quaternion).add(item.position);
  }
  function carry(key: Tool, item: T.Group, m: Steps, cue: Cue, sheath?: T.Group) {
    const { t, heavy, closed } = m;
    const { elapsed, reading } = cue;
    const u = reading?.pulse ?? elapsed;
    const play = key === "tea" && !reading ? bridge(m.elapsed, 4.282, 5.183, 5.749, 6.897) : cue.play;
    // A held prop follows an arm-led phrase. Pause at the high point
    // and offer it towards the audience before drawing it back.
    const salute = reading?.lift ?? bridge(m.elapsed, 4.298, 5.187, 5.579, 6.91);
    const offer = reading?.show ?? bridge(m.elapsed, 4.62, 5.92, 6.231, 7.176);
    const beat = Math.sin((reading ? u : m.elapsed - 4.522) * 3.215) * salute;
    const idle = Math.cos(4.613 * u),
      shake = Math.sin(6.2 * u),
      flutter = Math.sin(8.15 * u);
    const moving = ramp(t, m.contact, heavy ? 3.132 : 2.965);
    const high = ramp(t, m.contact, heavy ? 2.978 : 2.754);
    const arc = Math.sin(high * Math.PI);
    const wear = reading
      ? key === "kabuto"
        ? reading.helmet
        : reading.wear
      : bridge(m.elapsed, key === "kabuto" ? 4.222 : 4.435, key === "kabuto" ? 5.376 : 5.312, 5.919, 6.974);
    begin.copy(item.position);
    source.copy(item.quaternion);
    end.set(-1.587, -0.811, 1.796);
    const sword = key === "katana" ? swordFrame(m.age, !!reading) : undefined;
    const lever = key === "clap" ? slateFrame(elapsed, reading?.slate) : undefined;
    let assisted = 0;
    let wristTwist = 0.472;
    switch (key) {
      case "katana": {
        const { x, y, z, raise } = sword!;
        // One hand draws to his right. The other guides the lacquered
        // sheath away from the rising tip and holds it for the return.
        end
          .set(x, y, z)
          .lerp(
            local.set(-1.802 + 0.175 * offer, -1.498 + 0.12 * salute + 0.054 * beat, 2.038 + 0.126 * offer),
            raise,
          );
        angles(
          -0.038 * raise,
          (0.077 + 0.246 * Math.sin(2.46 * u)) * raise,
          drawAngle + (0.067 + 0.102 * offer + 0.043 * idle - drawAngle) * raise,
        );
        assisted = ramp(t, 2.245, 2.917);
        wristTwist = 0.282 + 0.228 * raise;
        break;
      }
      case "kunai":
        end.set(
          -2.009 + 0.328 * salute - 0.134 * offer,
          -0.966 + 0.606 * salute + 0.113 * beat,
          1.714 + 0.458 * offer,
        );
        angles(-0.114 + 0.183 * offer, 0.114 + 0.318 * offer, 0.328 - 0.454 * salute + 0.117 * beat);
        wristTwist = 0.202;
        break;
      case "tea": {
        // Tilt towards the drinker about the near rim. That point stays
        // on the moving lower lip even when the head tilts back.
        const tilt = 0.073 - 0.427 * play + 0.042 * Math.sin(u * 7.19) * play;
        angles(tilt, -0.13, -0.073 * play);
        inHead(face.copy(lip));
        face.z += 0.179;
        face.y += 0.003;
        face.sub(local.set(0, 0.223, -0.385).applyQuaternion(final));
        end
          .set(-1.141 + 0.454 * offer, -1.383 + 0.422 * salute + 0.055 * beat, 1.895 + 0.296 * offer)
          .lerp(face, play);
        wristTwist = 0.698;
        assisted = ramp(t, 1.965, 2.864);
        break;
      }
      case "lens": {
        const a = -0.609 + 0.069 * Math.sin(u * 5.17);
        angles(0.036, -0.104, a);
        inHead(face.copy(eye));
        face.z += 0.389 + 0.073 * beat;
        face.sub(local.set(0, 0.717, 0).applyQuaternion(final));
        end.set(-1.497 - 0.197 * salute, -1.083 + 0.41 * salute, 1.73 + 0.21 * offer).lerp(face, play);
        wristTwist = 1.19;
        break;
      }
      case "drum":
        end.set(
          -1.993 + 0.358 * salute + 0.119 * shake,
          -1.301 + 0.481 * salute + 0.17 * shake,
          1.847 + 0.255 * offer,
        );
        angles(-0.133 - 0.057 * idle, 0.276 * shake, 0.224 * idle);
        wristTwist = 0.43;
        break;
      case "fan":
        end.set(
          -1.972 + 0.263 * offer + 0.146 * flutter,
          -1.17 + 0.318 * salute + 0.117 * shake,
          1.794 + 0.254 * flutter,
        );
        angles(0.183 * flutter, 0.13 * flutter, 0.049 + 0.169 * flutter);
        wristTwist = 0.348;
        break;
      case "scroll":
        // Unroll beneath his chin. Turn it out to the house, to the
        // side of his face, with both hands still on the lacquer rods.
        if (reading) {
          end.set(
            -2.084 - 0.277 * offer + 0.045 * idle,
            -1.621 + 0.204 * salute + 0.578 * offer + 0.044 * beat,
            1.989 + 0.296 * offer,
          );
          angles(
            0.354 - 0.395 * offer,
            -0.336 + 0.36 * offer + 0.039 * idle,
            -0.113 + 0.198 * offer + 0.022 * beat,
          );
        } else {
          end.set(
            -2.167 + 0.613 * salute + 0.061 * idle,
            -1.244 + 0.416 * salute + 0.064 * beat,
            1.874 + 0.426 * offer,
          );
          angles(0.037, 0.248 - 0.387 * offer + 0.071 * idle, -0.131 + 0.152 * salute + 0.047 * beat);
        }
        wristTwist = 0.476;
        assisted = ramp(t, 2.194, 3.147);
        break;
      case "clap":
        end.set(
          -2.022 + 0.25 * offer - 0.106 * (lever?.angle ?? 0),
          -1.943 +
            0.225 * salute -
            0.372 * (lever?.angle ?? 0) +
            0.034 * shake -
            0.135 * (reading?.strike ?? clamp(1 - Math.abs(u - 1.11) * 4.84)),
          1.927 + 0.176 * offer,
        );
        angles(
          -0.024,
          0.089 + 0.151 * Math.cos(u * 4.12),
          -0.034 +
            (reading
              ? 0.06 * reading.strike - 0.027 * idle
              : 0.053 * Math.sin(27 * (elapsed - 1.033)) * play),
        );
        wristTwist = 1.14;
        assisted = ramp(t, 2.117, 2.989);
        break;
      case "kabuto":
      case "oni": {
        const helm = key === "kabuto";
        inHead(face.set(0, helm ? -0.103 : 0.103, helm ? -0.084 : 0.812));
        head.getWorldQuaternion(headAngle);
        actor.getWorldQuaternion(inv);
        headAngle.premultiply(inv.invert());
        const jump = Math.sin(wear * Math.PI);
        if (reading) {
          end.set(
            helm ? -0.328 : -1.111 + 0.128 * offer,
            (helm ? -2.539 : -1.971) + 0.116 * salute + 0.039 * beat,
            helm ? 1.898 : 2.068,
          );
        } else end.set(helm ? -0.447 : -0.907, helm ? -1.31 : -1.581, helm ? 1.785 : 2.144);
        end.lerp(face, wear);
        end.z += jump * (helm ? 0.505 : 0.451);
        end.y += jump * (helm ? 1.711 : 0.529);
        angles(helm ? 0.036 : -0.099, helm ? -0.134 : 0.148, 0.055 * idle).slerp(headAngle, wear);
        wristTwist = helm ? 0.728 : 0.957;
        assisted = ramp(t, helm ? 2.024 : 2.13, helm ? 2.91 : 3.042);
        break;
      }
    }
    item.quaternion.copy(source).slerp(final, moving);
    // Lift first. On return the same clearances are met in reverse.
    const translate = ramp(t, m.contact + 0.066, heavy ? 2.941 : 2.923);
    item.position.lerpVectors(begin, end, translate);
    item.position.y = begin.y + (end.y - begin.y) * high + arc * (heavy ? 0.624 : 0.414);
    item.position.z += arc * (heavy ? 0.694 : 0.279);
    if (key === "kabuto") {
      // Clear the lacquered rest before crossing the rim.
      item.position.y += bridge(t, 1.91, 2.29, 2.397, 2.748) * 0.896;
      item.position.z -= bridge(t, 2.049, 2.411, 2.581, 2.847) * 0.473;
    }
    handle.copy(item.position);
    support.copy(item.position);
    if (key === "kabuto" || key === "oni") {
      const helmet = key === "kabuto";
      const x = helmet ? 1.217 : 0.832,
        y = helmet ? 0.302 : -0.177,
        z = helmet ? 0.719 : 0.127;
      relative(handle, item, -x, y, z);
      relative(support, item, x, y, z);
    } else if (sword && sheath) {
      const { raise, mouthX, mouthY, tangent, x, y, z } = sword;
      // When both pieces touch, the moving mouth follows the local
      // tangent of the curved blade. Once clear, move it in stage space.
      cut.setFromEuler(euler.set(0, 0, drawAngle));
      mouth.set(mouthX, mouthY, 0).applyQuaternion(raise ? cut : item.quaternion);
      mouth.add(raise ? local.set(x, y, z) : item.position);
      tube.setFromEuler(euler.set(0, 0, tangent)).premultiply(raise ? cut : item.quaternion);
      if (raise) {
        mouth.lerp(local.set(0.573 + 0.056 * beat, -1.873 + 0.049 * shake, 1.87), raise);
        tube.slerp(tmp.setFromEuler(euler.set(0.046, 0.066, -1.879 + 0.064 * idle, "YXZ")), raise);
      }
      inv.copy(item.quaternion).invert();
      sheath.position.copy(mouth).sub(item.position).applyQuaternion(inv);
      sheath.quaternion.copy(tube).premultiply(inv);
      support.set(0.007, 0.534, 0).applyQuaternion(tube).add(mouth);
    } else if (key === "tea") {
      relative(support, item, 0.054, -0.313, 0.019);
    } else if (key === "scroll") {
      const page = scrollFrame(m.lift, cue.play, u, cue.unroll);
      relative(support, item, page.gripX, page.gripY, page.gripZ);
    } else if (lever) {
      relative(handle, item, -0.16, 0.116, 0.017);
      relative(support, item, lever.gripX, lever.gripY, lever.gripZ);
    }
    // Approach the stopped stand from the outside. Roll around the
    // real axis of each shaft instead of turning a hand in free space.
    primary.setFromEuler(
      euler.set(
        key === "katana" ? 0.092 : 0,
        key === "kabuto" ? 0.083 : key === "oni" ? -0.113 : -0.729,
        0,
        "YXZ",
      ),
    );
    if (key === "tea") {
      tmp.setFromEuler(euler.set(0, 0.328, 0)).premultiply(item.quaternion);
    } else if (heavy || key === "clap") {
      tmp
        .setFromEuler(euler.set(0, key === "kabuto" ? 0.787 : key === "oni" ? 0.771 : 0.348, 0))
        .premultiply(item.quaternion);
    } else {
      tmp.setFromEuler(euler.set(0, wristTwist, 0)).premultiply(item.quaternion);
    }
    primary.slerp(tmp, moving);
    if (!heavy && key !== "clap") {
      // The thumb and each finger run perpendicular to exactly the same
      // axis as the handle, including during the lift and on release.
      axis.set(0, 1, 0).applyQuaternion(primary);
      pole.set(0, 1, 0).applyQuaternion(item.quaternion);
      align.setFromUnitVectors(axis, pole);
      primary.premultiply(align);
    }
    second.copy(item.quaternion);
    if (sword && sheath) {
      second.copy(tube).multiply(tmp.setFromEuler(euler.set(0, -0.394, Math.PI, "ZXY")));
    } else if (key === "tea") {
      second.multiply(tmp.setFromEuler(euler.set(0, -1.045, -Math.PI / 2, "YXZ")));
    } else if (key === "scroll") {
      second.multiply(tmp.setFromEuler(euler.set(-0.04, -0.872, -0.382, "YXZ")));
    } else if (lever) {
      // Wrap the free fingers over the horizontal bar and lift from
      // the elbow. Keep the knuckles parallel to its moving axis.
      second.multiply(tmp.setFromEuler(euler.set(-0.04, -0.472, lever.angle + Math.PI / 2, "ZXY")));
    } else {
      second.multiply(
        tmp.setFromEuler(euler.set(0, key === "kabuto" ? -0.786 : key === "oni" ? -0.748 : -0.331, 0)),
      );
    }
    return {
      wear: key === "kabuto" ? wear : 0,
      handle,
      support,
      primary,
      second,
      assisted,
      open: 1 - closed,
    };
  }
  return carry;
}
