import * as T from "three";
import { group, turn, geometry, type XYZ, type Ink } from "./form";
import { radius } from "./brush";
import { smith, lightGold, oldGold, outline, kiku } from "./engraving";
import type { brocade } from "./pigments";

export type Fabrics = Record<"cloth" | "crimson" | "black" | "plates", ReturnType<typeof brocade>>;
export const red = "~#ad2715",
  orange = "~#d2431e",
  ivory = "*#f2cd88",
  midnight = "=#15151e",
  ore = "+#da8b32";
const { strand, ball, mesh, disk } = smith;
export const path = (fn: (u: number) => XYZ, n = 12) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
type Patch = (u: number, v: number) => XYZ;
export function bolt(parent: T.Object3D, at: XYZ, r = 0.031) {
  const [x, y, z] = at;
  return ball(parent, lightGold, x, y, z, r, r, 0.81 * r, 7);
}
// UVs follow the weave on the whole surface, including its reverse.
export function fabric(p: T.Object3D, c: Ink, at: Patch, n = 26, m = 10) {
  const xyz: number[] = [],
    tri: number[] = [],
    uv: number[] = [];
  if (p.userData.compact) {
    n = Math.max(6, Math.ceil(n * 0.7));
    m = Math.max(2, Math.ceil(m * 0.8));
  }
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i;
      xyz.push(...at(i / n, j / m));
      uv.push(i / n, 1 - j / m);
      if (i && j) tri.push(k - n - 2, k - 1, k - n - 1, k - 1, k, k - n - 1);
    }
  return mesh(p, geometry(xyz, tri, undefined, uv), c);
}
export function seam(p: T.Object3D, c: Ink, at: (u: number) => XYZ, r = 0.024, n = 26) {
  return strand(p, c, path(at, Math.min(n, 25)), r, 1, n, 5);
}
// Turned cloth with bias cut folds. The entire radius is closed at the
// wrist, ankle and collar. Bands are woven along that same curved surface.
export function tube(
  p: T.Object3D,
  c: Ink,
  y0: number,
  y1: number,
  radii: number[],
  depth = 1,
  folds = 0,
  n = 48,
  m = 15,
) {
  const at = (u: number, v: number, add = 0): XYZ => {
    const a = turn * (u - 0.5),
      h = Math.sin(v * 2.83 + 0.714);
    const r =
      radius(radii, v) +
      folds *
        (0.038 * Math.sin(7 * a + 4 * v + h) +
          0.027 * Math.cos(11 * a - 3 * v) +
          0.014 * Math.sin(19 * a + 0.83 * h)) +
      add;
    return [
      r * Math.sin(a),
      y0 + (y1 - y0) * v + folds * 0.036 * Math.sin(a * 3 + v * 5),
      depth * r * Math.cos(a),
    ];
  };
  fabric(p, c, at, n, m);
  const rim = (v: number, color: Ink, r: number, extra = 0) => seam(p, color, (u) => at(u, v, extra), r, n);
  return { at, rim };
}
export function bands(p: T.Object3D, c: Ink, y: number, w: number, r: number, d: number, rise = 0, z = 0) {
  const at = (u: number, v: number, bump = 0): XYZ => {
    const a = turn * (u - 0.5),
      relief = 0.03 * Math.sin(v * Math.PI) + bump;
    return [
      (r + relief) * Math.sin(a),
      y - w * v + rise * Math.sin(a + 0.21),
      z + (d + relief) * Math.cos(a),
    ];
  };
  fabric(p, c, at, 52, 5);
  return at;
}
// Cloth on the upper arm, then a short bell of vermilion brocade
// and a fitted wrist opening. The turn-back has its own dark lining.
export function sleeves(root: T.Object3D, kit: Fabrics, s: number) {
  const upper = group(root),
    fore = group(root);
  const sleeve = tube(
    upper,
    kit.cloth,
    0.218,
    -1.63,
    [0.312, 0.61, 0.669, 0.615, 0.66, 0.63, 0.54, 0.426],
    1,
    1.12,
    45,
  );
  for (const [v, c, r] of [
    [0.85, outline, 0.04],
    [0.878, oldGold, 0.016],
    [0.903, midnight, 0.031],
  ] as const)
    sleeve.rim(v, c, r);
  ball(upper, midnight, 0, -1.482, 0, 0.443, 0.402, 0.43, 16);
  const lacquer = tube(fore, kit.black, 0.12, -0.536, [0.37, 0.471, 0.513, 0.519, 0.477], 0.982, 0.39, 38, 7);
  for (const v of [0.31, 0.65, 0.95]) lacquer.rim(v, oldGold, 0.018, 0.02);
  const cuff = tube(
    fore,
    kit.crimson,
    -0.231,
    -1.51,
    [0.483, 0.578, 0.562, 0.506, 0.469, 0.443, 0.383, 0.333],
    0.947,
    0.786,
    46,
  );
  const rim = (u: number, v: number): XYZ => {
    const [x, y, z] = cuff.at(u, v, 0.045);
    const a = Math.cos(turn * u);
    return [x, y - 0.054 * z, z + 0.011 * Math.sin(3 * turn * u) + 0.022 * a];
  };
  for (const [v, c, r] of [
    [0.03, outline, 0.042],
    [0.045, red, 0.033],
    [0.094, ore, 0.014],
    [0.854, outline, 0.031],
    [0.863, ivory, 0.015],
    [0.925, red, 0.041],
    [0.977, outline, 0.045],
    [0.996, ivory, 0.036],
  ] as const) {
    seam(fore, c, (u) => rim(u, v), r, 38);
  }
  const flare = (u: number, v: number): XYZ => {
    const [x, y, z] = cuff.at(
      0.5 + s * (0.021 + 0.102 * v + 0.254 * u),
      0.965 - 0.901 * u,
      0.046 + 0.048 * v,
    );
    return [x, y + 0.042 * v, z + 0.043 * (1 - v)];
  };
  fabric(fore, kit.crimson, flare, 18, 6);
  for (const [v, c, r] of [
    [0.032, outline, 0.046],
    [0.095, ivory, 0.035],
    [0.222, red, 0.025],
    [0.91, outline, 0.014],
  ] as const)
    seam(fore, c, (u) => flare(u, v), r, 16);
  // Deep, narrow lining under the brocade. The animated wrist enters
  // the cuff directly instead of sitting on a painted ball.
  disk(fore, midnight, 0, -1.422, 0, 0.313, 0.324, 0.164, 32);
  disk(fore, outline, 0, -1.511, 0, 0.287, 0.276, 0.043, 32);
  for (const [y, r, d, c] of [
    [-1.487, 0.296, 0.026, red],
    [-1.504, 0.254, 0.016, oldGold],
    [-1.524, 0.219, 0.026, midnight],
  ] as const) {
    const border = smith.hoop(fore, c, 0, y, 0, r, d, 36);
    border.rotation.x = Math.PI / 2;
  }
  return { upper, fore };
}
// The shoulder scales now continue around the deltoid and down the back.
export function backplate(body: T.Object3D, shoulders: T.Group[], kit: Fabrics) {
  const nape = bands(body, kit.crimson, -1.099, 0.658, 0.788, 0.716, 0, -0.147);
  for (const v of [0.037, 0.281]) seam(body, v < 0.1 ? outline : ivory, (u) => nape(u, v), 0.029, 51);
  const row = (i: number, u: number, v: number, bump = 0): XYZ => {
    const a = 1.166 + u * (turn - 2.332);
    const level = i + v;
    const rx = radius([1.019, 1.418, 1.645, 1.641, 1.56, 1.483, 1.409, 1.364], level / 7) + bump;
    const rz = radius([0.69, 0.781, 0.858, 0.878, 0.889, 0.894, 0.916, 0.925], level / 7) + bump;
    return [
      (rx + 0.053 * v) * Math.sin(a),
      -1.09 - 0.315 * level - 0.134 * Math.cos(a) - 0.079 * Math.sin(a),
      -0.061 + (rz + 0.05 * v) * Math.cos(a),
    ];
  };
  for (let i = 6; i >= 0; i--) {
    fabric(body, i === 0 ? kit.black : kit.plates, (u, v) => row(i, u, v), 56, 5);
    seam(body, outline, (u) => row(i, u, 1), 0.033, 41);
    seam(body, oldGold, (u) => row(i, u, 0.936, 0.021), i === 0 ? 0.025 : 0.014, 41);
    if (!body.userData.compact)
      for (let k = 0; k < 20; k++) bolt(body, row(i, (k + 0.5) / 20, 0.204, 0.014), 0.023);
  }
  for (const [i, p] of shoulders.entries()) {
    const s = i ? 1 : -1;
    // The front plate has a deliberately asymmetric overlap.
    for (let k = 4; k >= 0; k--) {
      const rear = (u: number, v: number, r = 0): XYZ => {
        const level = k + v,
          a = 0.137 + Math.PI * 1.157 * u;
        const x = 0.743 + 0.086 * level + (0.689 + 0.018 * level + v * 0.046 + r) * Math.cos(a);
        const z = -0.257 - (0.958 + 0.02 * level + 0.037 * v + r) * Math.sin(a);
        return [s * x, -0.237 - 0.352 * level + 0.107 * Math.cos(1.3 * a) + 0.173 * Math.sin(u * Math.PI), z];
      };
      fabric(p, k ? kit.plates : kit.black, rear, 37, 4);
      // Close the rolled edge from the back to the original front plate.
      const flank = (u: number, v: number, add = 0): XYZ => {
        const level = (k ? k - 0.086 : 0) + v;
        const [x, y, z] = rear(0, v, add);
        const j = 1.204 + 0.148 * level + 0.016 * Math.sin(1.48 * level);
        const h = -0.226 - 0.347 * level + 0.028 * Math.sin(3.4 + level * 0.39);
        const f = 0.371 + 0.035 * v - 0.016 * level + (k ? 0.011 : 0.068 + 0.066 * Math.sin(v * Math.PI));
        return [
          x * (1 - u) + s * (j + add) * u + s * 0.089 * Math.sin(Math.PI * u),
          y * (1 - u) + h * u + 0.048 * Math.sin(Math.PI * u),
          z * (1 - u) + f * u,
        ];
      };
      fabric(p, k ? kit.plates : kit.black, flank, 19, 6);
      seam(p, midnight, (u) => flank(u, 1), 0.033, 16);
      seam(p, oldGold, (u) => flank(u, 0.939, 0.022), 0.019, 16);
      for (const u of [0.159, 0.51, 0.842]) bolt(p, flank(u, 0.204, 0.016), 0.028);
      for (const a of [0.373, 0.649]) {
        seam(p, outline, (v) => flank(a, v, 0.015), 0.043, 9);
        seam(p, red, (v) => flank(a + 0.037 * Math.sin(v * Math.PI), v, 0.046), 0.032, 10);
      }
      seam(p, outline, (u) => rear(u, 1), 0.034, 29);
      seam(p, oldGold, (u) => rear(u, 0.935, 0.018), 0.019, 30);
      for (let j = 1; j <= 9; j++) bolt(p, rear(j / 10, 0.19, 0.018), 0.026);
      for (const u of [0.127, 0.443, 0.734]) {
        seam(p, red, (v) => rear(u + 0.018 * Math.sin(Math.PI * v), v, 0.021), 0.031, 7);
      }
    }
    ball(p, midnight, s * 0.723, -0.596, -0.1, 0.698, 0.561, 0.92, 18);
    const top = (u: number, v: number): XYZ => [
      s * (0.719 + 0.769 * Math.sin(u * turn) * v),
      -0.224 + 0.179 * (1 - v * v) - 0.108 * v * Math.sin(u * turn),
      -0.195 + v * 1.088 * Math.cos(u * turn),
    ];
    fabric(p, kit.black, top, 29, 6);
    seam(p, oldGold, (u) => top(u, 1), 0.031, 33);
    seam(p, red, (u) => top(0.263, u), 0.049, 14);
  }
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const tie = path(
        (t) => [
          s * (1.025 - 0.258 * t + j * 0.057),
          -1.23 - 1.886 * t,
          -0.509 - 0.344 * t + 0.05 * Math.sin(t * 5.1),
        ],
        15,
      );
      strand(body, midnight, tie, 0.066, 1, 18, 6);
      strand(
        body,
        red,
        tie.map(([x, y, z]) => [x, y, z - 0.039] as XYZ),
        0.042,
        1,
        20,
        7,
      );
    }
    const strap = path((u) => [s * (0.343 + 0.843 * u), -2.847 + 1.548 * u, -1.016 + 0.541 * u * u], 13);
    strand(body, outline, strap, 0.111, 1, 17, 7);
    strand(
      body,
      red,
      strap.map(([x, y, z]) => [x, y, z - 0.066] as XYZ),
      0.082,
      1,
      17,
      7,
    );
  }
  const badge = group(body, 0, -1.954, -1.04);
  badge.rotation.y = Math.PI;
  disk(badge, outline, 0, 0, 0, 0.613, 0.604, 0.176, 33).rotation.x = Math.PI / 2;
  for (const r of [0.582, 0.509]) smith.hoop(badge, oldGold, 0, 0, 0.1, r, 0.024, 38);
  kiku(badge, 0, 0, 0.12, 0.445);
}
