import * as T from "three";
import { clamp } from "./form";
import { ramp, bridge, type Steps, type Tool } from "../../lib/stagecraft";
import type { Cue } from "./regalia";
import { front } from "./complexion";

// Choreograph the solid, then solve the two arms from its handles. The
// transfer curve has zero velocity at the instant a prop meets its shoe.
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const q = () => new T.Quaternion();
export function delivery(actor: T.Group, head: T.Group) {
  const begin = v(),
    end = v(),
    local = v(),
    face = v();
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
  function carry(key: Tool, item: T.Group, m: Steps, cue: Cue) {
    const { t, heavy, closed } = m;
    const { play, elapsed: u } = cue;
    const idle = Math.cos(4.613 * u),
      shake = Math.sin(6.2 * u),
      flutter = Math.sin(8.15 * u);
    const moving = ramp(t, m.contact, heavy ? 3.132 : 2.965);
    const high = ramp(t, m.contact, heavy ? 2.978 : 2.754);
    const arc = Math.sin(high * Math.PI);
    const wear = ramp(t, key === "kabuto" ? 2.518 : 2.273, key === "oni" ? 3.122 : 3.351);
    begin.copy(item.position);
    source.copy(item.quaternion);
    end.set(-1.587, -0.811, 1.796);
    let assisted = 0;
    let wristTwist = 0.472,
      pitch = -0.191;
    let broad = 0;
    switch (key) {
      case "katana": {
        const pose = ramp(t, 2.345, 3.257);
        end.set(-1.729 + 0.097 * shake, -1.484 + 0.078 * idle, 1.625);
        angles(
          -0.112 + 0.071 * pose,
          0.132 + 0.207 * Math.sin(2.46 * u),
          0.511 - 0.349 * pose + 0.058 * shake,
        );
        wristTwist = 0.205;
        break;
      }
      case "kunai":
        end.set(-1.981 - 0.128 * idle, -0.478 + 0.075 * shake, 1.785);
        angles(-0.096, 0.114, 0.041 + 0.074 * shake);
        wristTwist = 0.202;
        pitch = -0.356;
        break;
      case "tea": {
        inHead(face.copy(lip));
        face.x -= 0.173;
        face.y -= 0.367 + 0.019 * Math.sin(u * 9.27);
        face.z = 1.897;
        end.set(-1.249, -1.552, 1.829).lerp(face, play);
        angles(0.166 - 0.855 * play + 0.048 * Math.sin(u * 9.27) * play, -0.13, -0.083 * play);
        broad = 0.186;
        wristTwist = 0.698;
        pitch = -0.497;
        assisted = ramp(t, 1.965, 2.864);
        break;
      }
      case "lens": {
        const a = -0.383 + 0.087 * Math.sin(u * 5.17);
        angles(0.036, -0.104, a);
        inHead(face.copy(eye));
        face.z += 0.263;
        face.sub(local.set(0, 0.717, 0).applyQuaternion(final));
        end.set(-1.497, -1.083, 1.73).lerp(face, play);
        wristTwist = 0.612;
        pitch = -0.418;
        break;
      }
      case "drum":
        end.set(-1.708, -0.891 + 0.131 * shake, 1.792);
        angles(-0.136 - 0.059 * idle, 0.013, 0.105 * idle);
        wristTwist = 0.451 + 0.598 * Math.sin(u * 5.6) * play;
        break;
      case "fan":
        end.set(-1.695, -0.804 + 0.117 * shake, 1.799 + 0.144 * flutter);
        angles(0.017, 0.063 * flutter, -0.09 + 0.132 * flutter);
        wristTwist = 0.672 + 0.381 * flutter;
        break;
      case "scroll":
        end.set(-1.933 + 0.084 * idle, -0.741 + 0.061 * shake, 2.018);
        angles(0.037, 0.184 + 0.112 * idle, -0.071 + 0.05 * shake);
        wristTwist = 0.476;
        pitch = -0.131;
        assisted = ramp(t, 2.194, 3.147);
        break;
      case "clap":
        end.set(-1.487, -1.286 + 0.034 * shake - 0.101 * clamp(1 - Math.abs(u - 1.11) * 4.84), 1.87);
        angles(
          -0.024,
          0.089 + 0.151 * Math.cos(u * 4.12),
          -0.034 + 0.053 * Math.sin(27 * (u - 1.033)) * play,
        );
        wristTwist = 1.14;
        pitch = -0.149;
        assisted = ramp(t, 2.117, 2.989);
        break;
      case "kabuto":
      case "oni": {
        const helm = key === "kabuto";
        inHead(face.set(0, helm ? -0.103 : -0.042, helm ? -0.084 : 0.661));
        head.getWorldQuaternion(headAngle);
        actor.getWorldQuaternion(inv);
        headAngle.premultiply(inv.invert());
        const jump = Math.sin(wear * Math.PI);
        end.set(helm ? -0.318 : -0.811, helm ? -0.785 : -0.361, helm ? 1.723 : 1.877).lerp(face, wear);
        end.z += jump * (helm ? 0.505 : 0.451);
        end.y += jump * (helm ? 1.417 : 0.324);
        angles(helm ? 0.036 : -0.099, helm ? -0.134 : 0.148, 0.055 * idle).slerp(headAngle, wear);
        wristTwist = helm ? 0.728 : 0.957;
        pitch = helm ? -0.765 : -0.372;
        assisted = ramp(t, helm ? 2.024 : 2.13, helm ? 2.91 : 3.042);
        break;
      }
    }
    item.quaternion.copy(source).slerp(final, moving);
    // Lift first. On return the same clearances are met in reverse.
    const translate = ramp(t, m.contact + 0.094, heavy ? 2.962 : 2.931);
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
      const x = helmet ? 1.217 : 0.866,
        y = helmet ? 0.302 : -0.201,
        z = helmet ? 0.719 : 0.41;
      relative(handle, item, -x, y, z);
      relative(support, item, x, y, z);
    } else if (key === "tea") {
      handle.x -= 0.253 * moving;
      handle.y += 0.047 - 0.084 * moving;
      handle.z -= 0.151 * moving;
      support.y -= 0.28;
      support.z -= 0.045;
      support.x += 0.126;
      broad += 0.796 * (1 - moving);
    } else if (key === "scroll") {
      const f = clamp((m.lift - 0.59) * 1.295 + 0.52 * cue.play);
      const unfold = 0.109 + 0.891 * f * f * (3 - 2 * f);
      relative(support, item, 1.073, 0.798 - 1.485 * unfold, 0.039);
    } else if (key === "clap") {
      relative(support, item, 0.952, 0.023, 0.071);
    }
    const loaded = clamp(moving);
    const lean = key === "tea" ? 0.575 : key === "katana" ? 0.307 : 0.477;
    primary.setFromEuler(
      euler.set(
        key === "kabuto" ? -0.483 : lean,
        key === "kabuto" ? 0.156 : key === "oni" ? -0.41 : -0.664,
        0.019,
        "YXZ",
      ),
    );
    tmp.setFromEuler(euler.set(pitch, wristTwist, 0.015, "YXZ"));
    // A narrow tool turns with his wrist. The helmet turns between the palms.
    if (!heavy && key !== "tea" && key !== "clap") tmp.premultiply(item.quaternion);
    primary.slerp(tmp, loaded);
    second.setFromEuler(euler.set(-0.124, key === "tea" ? -1.193 : -0.91, -0.071, "YXZ"));
    if (key === "scroll") second.multiply(tmp.setFromEuler(euler.set(0.041, 0.324, 0.511)));
    // Fingers fan just above the support, the thumb closes last.
    if (key === "tea") second.setFromEuler(euler.set(-0.361, -1.297, -1.459, "YXZ"));
    const open = 1 - closed + (key === "tea" ? 0.274 * moving : 0);
    return { wear: key === "kabuto" ? wear : 0, handle, support, primary, second, assisted, broad, open };
  }
  return carry;
}
