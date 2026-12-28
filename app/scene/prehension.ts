import * as T from "three";
import { geometry, type XYZ } from "./form";
import { ramp } from "../../lib/stagecraft";

// Tool coordinates: +Y runs up the handle, +Z goes from the wrist to
// the knuckles, +X from the heel of the hand to the fingertips. Reflect
// across X for the left hand. Map both poses back into the painted mesh.
const matrix = new T.Matrix4().makeBasis(
  new T.Vector3(0, 0, 1),
  new T.Vector3(0.94, -0.342, 0).normalize(),
  new T.Vector3(0.342, 0.94, 0).normalize(),
);
export const wristBasis = new T.Quaternion().setFromRotationMatrix(matrix);
export const holdCentre = new T.Vector3(0.074, 0.042, 0.828);
const cupExtra = 0.227;
export const deepGrip = cupExtra;
const toWorld = (p: T.Vector3) => p.applyQuaternion(wristBasis);
const canonical = (pt: XYZ) => new T.Vector3(...pt);
const fingers = [
  // Width at the base, vertical station, reach, outward fan.
  [0.101, 0.246, 1, 0.072],
  [0.107, 0.066, 1.055, 0.019],
  [0.099, -0.101, 0.949, -0.046],
  [0.086, -0.264, 0.81, -0.101],
];
type Form = [number, number, number, number, number];
const target = (row: Form, open: boolean) => {
  const [x, y] = row;
  const index =
    x === 894 || x === 899
      ? 0
      : x === 874
        ? 1
        : x === 867
          ? y === 463
            ? 2
            : 3
          : x === 941 || x === 945
            ? 4
            : 5;
  const pts: XYZ[] = [];
  const widths: number[] = [],
    depths: number[] = [];
  const span = (x: number, y: number, z: number, r: number, d = r) => {
    pts.push([x, y, z]);
    widths.push(r);
    depths.push(d);
  };
  if (index === 5) {
    // Heel of the palm, transverse arch and metacarpals.
    span(-0.074, -0.042, -0.966, 0.091, 0.069);
    span(-0.074, -0.041, -0.873, 0.204, 0.167);
    span(-0.076, -0.023, -0.748, 0.216, 0.184);
    span(-0.085, -0.008, -0.594, 0.255, 0.189);
    span(-0.111, 0.008, -0.448, 0.314, 0.196);
    span(-0.152, 0.018, -0.313, 0.356, 0.169);
    span(-0.197, 0.016, -0.191, 0.354, 0.126);
    span(-0.204, 0.006, -0.117, 0.287, 0.104);
    span(-0.188, -0.011, -0.085, 0.134, 0.061);
    span(-0.18, -0.034, -0.066, 0.007);
  } else if (index === 4) {
    // Opposing thumb, with the thenar eminence rooted in the heel.
    span(-0.128, 0.01, -0.691, 0.012);
    span(-0.057, 0.069, -0.554, 0.144, 0.146);
    span(0.026, 0.132, -0.427, 0.161, 0.152);
    if (open) {
      span(0.119, 0.218, -0.356, 0.142);
      span(0.214, 0.297, -0.241, 0.121);
      span(0.283, 0.371, -0.12, 0.099);
      span(0.307, 0.411, 0.061, 0.084);
      span(0.307, 0.434, 0.112, 0.059);
      span(0.305, 0.449, 0.138, 0.007);
    } else {
      span(0.112, 0.177, -0.31, 0.131);
      span(0.194, 0.201, -0.172, 0.108);
      span(0.252, 0.167, -0.036, 0.098);
      span(0.25, 0.13, 0.076, 0.084);
      span(0.217, 0.123, 0.123, 0.061);
      span(0.197, 0.111, 0.154, 0.006);
    }
  } else {
    const [r, h, size, swing] = fingers[index];
    span(-0.146, h * 0.802, -0.373, 0.017);
    span(-0.195, h * 0.894, -0.266, r * 1.14);
    span(-0.214, h, -0.155, r * 1.09);
    if (open) {
      span(-0.242, h + swing * 0.19, -0.029, r);
      span(-0.224, h + swing * 0.43, 0.114 * size, r * 0.95);
      span(-0.188, h + swing * 0.74, 0.226 * size, r * 0.896);
      span(-0.144, h + swing, 0.361 * size, r * 0.84);
      span(-0.11, h + swing * 1.142, 0.457 * size, r * 0.706);
      span(-0.079, h + swing * 1.23, 0.504 * size, r * 0.461);
      span(-0.064, h + swing * 1.27, 0.52 * size, 0.004);
    } else {
      span(-0.207, h, 0.014, r);
      span(-0.149, h - 0.012, 0.135 * size, r * 0.96);
      span(-0.039, h - 0.019, 0.203 * size, r * 0.939);
      span(0.081 * size, h - 0.023, 0.181 * size, r * 0.852);
      span(0.163 * size, h - 0.031, 0.106 * size, r * 0.773);
      span(0.172 * size, h - 0.03, 0.027, r * 0.662);
      span(0.151 * size, h - 0.031, -0.018, 0.012);
    }
  }
  const spline = new T.CatmullRomCurve3(pts.map(canonical));
  const at = (w: number[], t: number) => {
    const a = t * (w.length - 1),
      k = Math.min(w.length - 2, Math.floor(a)),
      u = a - k;
    return w[k] + (w[k + 1] - w[k]) * u;
  };
  const up = new T.Vector3(0, 1, 0);
  return {
    index,
    form(u: number) {
      const centre = spline.getPoint(u),
        dir = spline.getTangent(u);
      const other = new T.Vector3().crossVectors(dir, up).normalize();
      const vertical = new T.Vector3().crossVectors(other, dir).normalize();
      return { centre, vertical, other, w: at(widths, u), d: at(depths, u) };
    },
  };
};
// Offset the grip around a wide bowl without scaling the fingers.
export function gripSurface(geo: T.BufferGeometry, start: Form, n: number, m: number, isLeft: boolean) {
  const factor = isLeft ? 0.00478 : 0.00481;
  const base = isLeft ? new T.Vector3(-0.81, -1.41, -0.229) : new T.Vector3(-0.872, -1.564, -0.235);
  const expansion: number[] = [];
  for (const flat of [false, true]) {
    const { form, index } = target(start, flat);
    const pts: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        { centre, vertical, other, w, d } = form(u);
      for (let j = 0; j < m; j++) {
        // Keep the radial seam of each ring on the same side of the
        // painted hand. Reversing its phase would pinch the wrist at 50%.
        const a = Math.PI + (2 * Math.PI * j) / m;
        const sample = centre
          .clone()
          .addScaledVector(vertical, w * Math.cos(a))
          .addScaledVector(other, d * Math.sin(a));
        if (!flat) {
          const radial = new T.Vector3(centre.x, 0, centre.z).normalize();
          const out = ramp(u, 0.026, index === 5 ? 0.903 : 0.429);
          radial.multiplyScalar(out);
          if (index === 4) radial.z *= 0.721;
          radial.y = -0.089 * centre.y;
          radial.z += index === 5 ? ramp(u, 0.124, 0.658) : ramp(u, 0, 0.353);
          expansion.push(
            ...toWorld(radial)
              .multiplyScalar(cupExtra / factor)
              .toArray(),
          );
        }
        pts.push(
          ...toWorld(sample.add(holdCentre))
            .add(base)
            .multiplyScalar(1 / factor)
            .toArray(),
        );
      }
    }
    const mesh = geometry(pts, Array.from(geo.index!.array));
    const channel = flat ? "extended" : "wrapped";
    geo.setAttribute(channel, mesh.attributes.position.clone());
    geo.setAttribute(channel + "Normal", mesh.attributes.normal.clone());
    mesh.dispose();
  }
  geo.setAttribute("wide", new T.Float32BufferAttribute(expansion, 3));
}
