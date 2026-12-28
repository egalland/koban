import * as T from "three";
import { ramp, limit } from "../../lib/stagecraft.ts";
import type { Tool } from "../../lib/stagecraft.ts";

// Each palm has its own moving skeleton. Distances are measured from the
// object, with Y along a handle and Z from the wrist towards the knuckles.
// Keep the original drawn coin pose as the rest pose of the same skin.
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// Orient the thumb behind the palm in the illustrated rest pose. Keep
// index and little finger on their own side throughout the reach.
const basis = new T.Matrix4().makeBasis(
  v(0, 0, -1),
  v(-0.94, 0.342, 0).normalize(),
  v(0.342, 0.94, 0).normalize(),
);
export const wristBasis = new T.Quaternion().setFromRotationMatrix(basis);
export type Grip = Tool | "rail" | "pinch" | "saucer" | "roll" | "palm" | "resolve" | "beckon";
export type Side = 1 | -1;
export type ShapeHand = (
  side: Side,
  weight: number,
  opening?: number,
  kind?: Grip,
  anchor?: T.Vector3,
  shaping?: number,
) => void;
export function wristPath() {
  // A relative rotation is a point on the unit 4-sphere. Follow the
  // same lift of that point throughout a reach, even as the breathing
  // pose passes 180 degrees. A per-frame short arc flips at that cut.
  const paths = Array.from({ length: 3 }, () => ({ last: new T.Quaternion(), kind: "", weight: 0 }));
  const relative = new T.Quaternion(),
    fraction = new T.Quaternion();
  return (bone: T.Group, to: T.Quaternion, amount: number, kind: Grip, slot: number, depositing: boolean) => {
    const path = paths[slot];
    relative.copy(bone.quaternion).invert().multiply(to);
    const rolling =
      path.kind === kind &&
      path.weight > 0.001 &&
      path.weight < 0.999 &&
      Math.abs(amount - path.weight) < 0.631;
    // Near a half-turn, choose the arc that rolls the palm over the rail
    // and back. The two passes on a hand-off have separate histories.
    const roll = relative.x * 0.342 + relative.y * 0.94;
    const crossing =
      slot === 2 || (slot === 0 && kind !== "rail" && depositing)
        ? -roll
        : slot === 0 && kind === "rail" && !depositing
          ? roll
          : relative.w;
    const branch = Math.abs(relative.w) < 0.643 ? crossing : relative.w;
    if ((rolling ? relative.dot(path.last) : branch) < 0)
      relative.set(-relative.x, -relative.y, -relative.z, -relative.w);
    path.last.copy(relative);
    path.kind = kind;
    path.weight = amount;
    if (amount > 0.9999) {
      bone.quaternion.copy(to);
      return;
    }
    const { x, y, z, w } = relative;
    const length = Math.hypot(x, y, z);
    if (length < 0.000001) {
      bone.quaternion.copy(to);
      return;
    }
    const half = Math.atan2(length, w) * amount;
    const k = Math.sin(half) / length;
    bone.quaternion.multiply(fraction.set(x * k, y * k, z * k, Math.cos(half)));
  };
}
const diameter: Record<Grip, number> = {
  katana: 0.232,
  kunai: 0.17,
  lens: 0.137,
  drum: 0.136,
  scroll: 0.14,
  fan: 0.118,
  tea: 0.737,
  clap: 0.167,
  kabuto: 0.214,
  oni: 0.158,
  rail: 0.19,
  pinch: 0.086,
  saucer: 0.14,
  roll: 0.154,
  palm: 0.128,
  resolve: 0.083,
  beckon: 0.105,
};
export function heel(g: Grip) {
  switch (g) {
    case "tea":
      return [0.312, 0.024, 0.848];
    case "saucer":
      return [0.114, 0.018, 0.792];
    case "pinch":
      return [0.041, 0.19, 1.083];
    case "roll":
      return [0.013, 0.113, 0.944];
    case "clap":
      return [0.118, 0.043, 0.841];
    case "oni":
      return [0.101, 0.041, 0.86];
    case "kabuto":
      return [0.13, 0.066, 0.865];
    case "rail":
      return [0.14, 0.034, 0.815];
    default:
      return [0.088, 0.041, 0.822];
  }
}
const lengths = [1, 1.055, 0.969, 0.833],
  rows = [0.254, 0.075, -0.104, -0.261],
  pads = [0.093, 0.097, 0.088, 0.077];
const splay = [0.099, 0.028, -0.055, -0.126];
const bones = 11,
  sections = 6 * bones;
const ringWidth = [0.22, 1.09, 1.094, 1, 0.946, 0.983, 0.91, 0.86, 0.784, 0.641, 0.049];
const ringDepth = [0.16, 1.183, 1.076, 1.02, 0.91, 1, 0.886, 0.927, 0.834, 0.671, 0.034];
const palmWidth = [0.112, 0.211, 0.216, 0.247, 0.315, 0.354, 0.363, 0.352, 0.322, 0.223, 0.013];
const palmDepth = [0.077, 0.178, 0.194, 0.186, 0.202, 0.176, 0.143, 0.126, 0.111, 0.071, 0.016];
const root = [-0.227, -0.06, 0.092, 0.223, 0.348, 0.477, 0.579, 0.642, 0.692, 0.753, 0.816];
const thumbSize = [0.041, 0.118, 0.165, 0.154, 0.135, 0.12, 0.102, 0.107, 0.096, 0.073, 0.014];
// One row of the rail follows a circular arc even across the width of
// the hand. The other radii follow the actual profile of the thrown cup.
const bowl = [0.392, 0.371, 0.342, 0.248];
const lerp = (a: number, b: number, w: number) => a + (b - a) * w;
export function phalanges(left: boolean) {
  const factor = left ? 0.00478 : 0.00481;
  const base = left ? v(-0.81, -1.41, -0.229) : v(-0.872, -1.564, -0.235);
  const frame = Array.from({ length: sections * 3 }, () => v());
  const centre = Array.from({ length: sections }, () => v());
  const width = new Float32Array(sections),
    depth = new Float32Array(sections);
  const dir = v(),
    up = v(0, 1, 0),
    across = v(),
    heelGap = v(),
    anchor = v(),
    closedPoint = v(),
    openPoint = v();
  let shaping = 1;
  const register = (i: number, x: number, y: number, z: number, w: number, d = w) => {
    const j = i % bones,
      row = Math.floor(i / bones);
    const shift = row === 5 ? 1 - ramp(j, 0, 8) : row === 4 ? 1 - ramp(j, -1, 4) : 1 - ramp(j, -2, 2);
    // During a hand-off, the first pass has already posed the hand on
    // the rail this frame. Interpolate the joint centres, then rebuild
    // the section frame. Interpolating skin vertices can flatten a digit.
    const c = centre[i];
    c.x += shaping * (x - heelGap.x * shift - c.x);
    c.y += shaping * (y - heelGap.y * shift - c.y);
    c.z += shaping * (z - heelGap.z * shift - c.z);
    width[i] += shaping * (w - width[i]);
    depth[i] += shaping * (d - depth[i]);
  };
  function build(g: Grip, opening: number, offset: T.Vector3, amount = 1) {
    shaping = amount;
    // Fingers can keep their contact while the wrist inclines. Only the
    // heel and metacarpals absorb that change, not the finger pads.
    const [x, y, z] = heel(g);
    anchor.set(x, y, z);
    heelGap.copy(offset).sub(anchor);
    const r = diameter[g] / 2;
    const cup = g === "tea",
      tray = g === "saucer",
      pinch = g === "pinch",
      roll = g === "roll";
    const edge = g === "oni" || g === "kabuto" || g === "clap";
    const flat = tray || g === "palm";
    const back = cup ? -0.458 : tray ? -0.116 : pinch ? -0.161 : flat ? -0.096 : -(r + 0.113);
    // Arched thenar and palm. Narrow into the bracer at the wrist.
    for (let j = 0; j < bones; j++) {
      const u = ramp(j, 1, 8);
      const px = lerp(-x, back, u) - 0.014 * Math.sin(Math.PI * u);
      const py = lerp(-y, 0, ramp(j, 0.1, 6));
      const pz = -z + root[j] * (pinch ? 0.847 : 0.887);
      register(55 + j, px, py, pz, palmWidth[j], palmDepth[j]);
    }
    for (let i = 0; i < 4; i++) {
      const pad = pads[i],
        h = cup ? [0.159, 0.006, -0.133, -0.248][i] : rows[i];
      const size = lengths[i];
      const radius = (cup ? bowl[i] : r) + pad * 0.941;
      const near = cup ? -radius : back;
      for (let j = 0; j < bones; j++) {
        const u = limit((j - 2) / 8);
        const uncoil = ramp(
          opening,
          0.011 + i * 0.059 + 0.071 * (1 - u),
          0.756 + i * 0.044 + 0.097 * (1 - u),
        );
        const shift = [-0.414, -0.274, -0.151, -0.016, 0.119, 0.237, 0.34, 0.43, 0.509, 0.562, 0.598][j];
        const reach = 0.598 * size;
        // The three phalanges begin at different times. Extend the
        // proximal first, and let the soft tip be the last to settle.
        const fan = shift > 0 ? splay[i] * u : 0;
        const start = lerp(back, near, ramp(j, 0, 3));
        const outward = shift < 0 ? shift : shift * size;
        openPoint.set(start - 0.036 * u + 0.068 * u * u * u, h + fan, outward - (pinch ? 0.251 : 0));
        if (j < 3) {
          const zz = shift - (pinch ? 0.251 : 0);
          const cy = h * (0.84 + 0.08 * j);
          openPoint.set(lerp(back, start, ramp(j, 0, 3)), cy, zz);
          register(i * bones + j, openPoint.x, cy, zz, pad * ringWidth[j], pad * ringDepth[j]);
          continue;
        }
        if (tray) {
          // This hand is below the foot of the chawan, palm up.
          closedPoint.set(-0.101 + 0.138 * u ** 4, h + fan * 0.297, outward);
        } else if (pinch && i === 0) {
          // An index opposed to the thumb, the beard goes between them.
          closedPoint.set(
            -0.161 + 0.066 * u - 0.036 * Math.cos(u * 4.4),
            h - 0.059 * u,
            outward * 0.668 - 0.273,
          );
        } else if (roll && i < 2) {
          closedPoint.set(
            -0.148 + 0.144 * u - 0.078 * Math.sin(u * 3.13),
            h - 0.028 * u,
            outward * 0.818 - 0.124,
          );
        } else if (edge) {
          // Four fingertips curl onto the front face of the plate. The
          // opposing thumb is behind the thin edge, never in the graphic.
          const a = Math.min(1.59, 3.126 * size * u);
          const ex = -radius * Math.cos(a) + Math.max(0, reach * u - 0.316);
          const ez = radius * Math.sin(a) - 0.023 * ramp(u, 0.728, 1);
          closedPoint.set(ex, h - 0.012 * u, ez);
        } else {
          const effective = pinch ? 0.154 : radius;
          const a = (pinch ? 3.774 : Math.min(4.039, 0.715 / Math.max(0.112, effective))) * size * u;
          const fall = 1 - 0.106 * ramp(u, 0.604, 1);
          const px = -effective * Math.cos(a) * fall;
          const pz = effective * Math.sin(a) * fall - (pinch ? 0.26 : 0);
          closedPoint.set(px, h - 0.021 * u, pz);
          if (cup) {
            closedPoint.z += 0.041 * u;
            closedPoint.x -= 0.081 * u * u;
          }
          if (g === "rail") closedPoint.x += (h * h) / 5.566;
        }
        const curl = flat && !tray ? 1 : g === "beckon" && i === 0 ? 1 : uncoil;
        const a = closedPoint.lerp(openPoint, curl);
        register(i * bones + j, a.x, a.y, a.z, pad * ringWidth[j], pad * ringDepth[j]);
      }
    }

    // Three thumb joints. The saddle joint sweeps forward, then the
    // pad comes back towards the index on the opposite side of the solid.
    const point = (i: number, px: number, py: number, pz: number) => {
      const u = ramp(i, 1, 10);
      const open = ramp(opening, 0.163, 0.982);
      const activate = flat && !tray ? 1 : open;
      register(
        44 + i,
        px + u * (tray ? 0.041 : 0.193) * activate,
        py + u * 0.154 * activate,
        pz - u * 0.096 * activate,
        thumbSize[i],
      );
    };
    point(0, -x - 0.066, -y, -z + 0.146);
    point(1, -x + 0.022, 0.026, -z + 0.247);
    point(2, -x + 0.099, 0.094, -z + 0.338);
    if (cup) {
      point(3, -0.086, 0.146, -0.477);
      point(4, 0.052, 0.171, -0.493);
      point(5, 0.176, 0.175, -0.459);
      point(6, 0.279, 0.173, -0.402);
      point(7, 0.353, 0.152, -0.333);
      point(8, 0.409, 0.131, -0.258);
      point(9, 0.425, 0.106, -0.209);
      point(10, 0.418, 0.098, -0.161);
    } else if (tray) {
      point(3, 0.014, 0.196, -0.332);
      point(4, 0.029, 0.272, -0.257);
      point(5, 0.051, 0.326, -0.162);
      point(6, 0.094, 0.36, -0.076);
      point(7, 0.164, 0.377, -0.028);
      point(8, 0.226, 0.399, 0.016);
      point(9, 0.274, 0.388, 0.043);
      point(10, 0.315, 0.374, 0.058);
    } else if (pinch || roll) {
      point(3, 0.133, 0.154, -0.564);
      point(4, 0.188, 0.196, -0.451);
      point(5, 0.218, 0.221, -0.335);
      point(6, 0.211, 0.228, -0.214);
      point(7, 0.184, 0.226, -0.11);
      point(8, 0.146, 0.213, -0.032);
      point(9, 0.119, 0.192, 0.032);
      point(10, 0.095, 0.181, 0.067);
    } else if (edge) {
      point(3, 0.098, 0.149, -0.342);
      point(4, 0.149, 0.183, -0.277);
      point(5, 0.205, 0.211, -r - 0.137);
      point(6, 0.266, 0.212, -r - 0.115);
      point(7, 0.343, 0.193, -r - 0.101);
      point(8, 0.412, 0.17, -r - 0.086);
      point(9, 0.448, 0.144, -r - 0.075);
      point(10, 0.482, 0.129, -r - 0.053);
    } else {
      point(3, 0.104, 0.147, -0.336);
      point(4, 0.151, 0.194, -0.249);
      point(5, r + 0.091, 0.234, -0.163);
      point(6, r + 0.112, 0.275, -0.068);
      point(7, r + 0.112, 0.307, 0.022);
      point(8, r + 0.077, 0.341, 0.092);
      point(9, r + 0.031, 0.36, 0.13);
      point(10, r - 0.018, 0.364, 0.152);
    }
    for (let i = 0; i < sections; i++) {
      const n = i % bones;
      const p = frame[3 * i],
        a = frame[3 * i + 1],
        b = frame[3 * i + 2];
      dir.subVectors(centre[i + (n === 10 ? 0 : 1)], centre[i - (n ? 1 : 0)]).normalize();
      across.crossVectors(dir, up).normalize();
      p.copy(centre[i])
        .add(offset)
        .applyQuaternion(wristBasis)
        .add(base)
        .multiplyScalar(1 / factor);
      a.crossVectors(across, dir)
        .normalize()
        .applyQuaternion(wristBasis)
        .multiplyScalar(width[i] / factor);
      b.copy(across)
        .applyQuaternion(wristBasis)
        .multiplyScalar(depth[i] / factor);
    }
  }
  build("palm", 1, v(...heel("palm")));
  return { frame, build };
}
export function gripSurface(geo: T.BufferGeometry, n: number, m: number) {
  const rows = new Float32Array((n + 1) * m * 3);
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < m; j++) {
      const a = (Math.PI * 2 * j) / m;
      rows.set([i / n, Math.cos(a), Math.sin(a)], (i * m + j) * 3);
    }
  geo.setAttribute("section", new T.BufferAttribute(rows, 3));
}
export const jointShader = `
 attribute vec3 section;
 uniform vec3 bones[198];
 varying vec4 nail;
 vec3 spline(vec3 a,vec3 b,vec3 c,vec3 d,float t){
    return b+.5*t*(c-a+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
 }
 vec3 joint(int idx,int start,float t){
   return spline(bones[max(start,idx-3)],bones[idx],bones[idx+3],bones[min(start+30,idx+6)],t);
 }
 vec3 lathe(int param){
   float u=section.x*10.;
   int j=min(9,int(u));
   int start=int(mod(channel+5.,6.))*33+param;
   return joint(start+j*3,start,u-float(j));
 }
 vec3 skinPoint(){
   vec3 rest=position+straighten()*unroll;
   nail=vec4(section.xy,channel==5.?-section.z:section.z,channel);
   if(handling<=.001)return rest;
   vec3 goal=lathe(0)+section.y*lathe(1)+section.z*lathe(2);
   return mix(rest,goal,handling);
 }
 vec3 surface(){
    vec3 n=mix(normal,openNormal,straighten());
    if(handling<=.001)return normalize(n);
    vec3 a=lathe(1),b=lathe(2);
    vec3 skin=section.y*a/max(.001,dot(a,a))+section.z*b/max(.001,dot(b,b));
    return normalize(mix(n,normalize(skin),handling));
 }
`;
