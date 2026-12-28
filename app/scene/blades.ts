import * as T from "three";
import { guard, bladeLength, bend } from "../../lib/stagecraft";
import { group, turn, geometry, type XYZ } from "./form";
import { smith, oldGold, lightGold, outline, kiku } from "./engraving";
import { red, ivory, orange, midnight, seam, ore } from "./tailor";
import { cord, type Cue } from "./regalia";
import { ease } from "../../lib/acting";

const { ball, mesh, disk, strand, hoop } = smith;
// Dark shinogi, translucent steel and the pale undulating temper line are
// independent strips. The high ridge is present on both faces of the blade.
function blade(p: T.Group, len: number, tip: boolean) {
  const n = tip ? 7 : 61;
  const pts: number[] = [],
    tri: number[] = [],
    color: number[] = [];
  const bands = tip
    ? ["#edecdc", "#697278", "#181e26", "#484d54", "#121b23", "#7e8889", "#d7ded6"]
    : ["#16202a", "#7e909a", "#ecf1e4", "#c6d3d5", "#869fa7", "#51707f", "#c2d7d9", "#24323a"];
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const t = tip ? [0, 0.063, 0.133, 0.411, 0.665, 0.814, 0.92, 1][i] : u;
      const curve = tip ? 0 : bend * u * u;
      const w = tip
        ? [0.046, 0.229, 0.208, 0.153, 0.087, 0.049, 0.024, 0.002][i]
        : 0.11 * (1 - 0.147 * u) * Math.sqrt(1 - ease((u - 0.918) / 0.09));
      const hamon = -0.366 + 0.063 * Math.sin(t * 129) + 0.023 * Math.cos(t * 212);
      const slice = tip
        ? [-1, -0.82, -0.171, 0, 0.171, 0.82, 1]
        : [-1, -0.942, -0.826, hamon - 0.042, hamon + 0.023, 0.548, 0.867, 1];
      for (const [j, x] of slice.entries()) {
        const a = pts.length / 3,
          m = slice.length;
        const z = tip ? 1 - Math.abs(x) : x < 0.58 ? (x + 1) / 1.58 : (1 - x) / 0.42;
        pts.push(x * w + curve, len * t, s * z * (tip ? 0.083 : 0.048));
        const c = new T.Color(bands[j]);
        const shade = tip ? 0.75 + 0.21 * t : 0.796 + 0.139 * Math.sin(t * 11.4) + 0.065 * Math.cos(t * 19);
        color.push(c.r * shade, c.g * shade, c.b * shade);
        if (i && j)
          tri.push(
            ...(s > 0
              ? [a - m - 1, a - m, a - 1, a - m, a, a - 1]
              : [a - m - 1, a - 1, a - m, a - m, a - 1, a]),
          );
      }
    }
  }
  mesh(p, geometry(pts, tri, color), "*#ffffff");
  if (!tip) {
    for (const s of [-1, 1])
      seam(
        p,
        "=#fff5dd",
        (t) => [
          bend * t * t - 0.094 * (1 - 0.147 * t) * Math.sqrt(1 - ease((t - 0.918) / 0.089)),
          len * t,
          0.004 * s,
        ],
        0.008,
        38,
      );
  }
}
function binding(p: T.Object3D, len: number, r: number, small = false) {
  disk(p, small ? midnight : ivory, 0, -len / 2, 0, r * 0.967, r, len, 17);
  const rows = small ? 5 : 9;
  for (let i = 0; i < rows; i++) {
    for (const s of [-1, 1]) {
      const at = (u: number): XYZ => [
        r * Math.sin(turn * u),
        (-(i + 0.502 + s * 0.45 * Math.cos(turn * u)) / rows) * len,
        r * Math.cos(turn * u),
      ];
      seam(p, small ? (i % 2 ? red : orange) : s > 0 ? midnight : "~#142c3d", at, r * 0.23, 18);
    }
  }
  for (const t of [0, 0.965]) {
    disk(p, outline, 0, -t * len, 0, r * 1.23, r * 1.26, 0.105, 18);
    disk(p, oldGold, 0, -t * len, 0, r * 1.269, r * 1.285, 0.061, 18);
  }
}
function tsuka(p: T.Group, dim = 1) {
  const handle = group(p);
  handle.scale.setScalar(dim);
  binding(handle, 1.128, 0.104);
  disk(handle, outline, 0, -0.045, 0, 0.316, 0.329, 0.074, 32);
  disk(handle, oldGold, 0, -0.044, 0, 0.333, 0.33, 0.041, 31);
  for (const z of [-1, 1]) {
    disk(handle, midnight, 0, -0.046 + z * 0.035, 0, 0.293, 0.293, 0.017, 29);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * turn;
      ball(
        handle,
        oldGold,
        0.203 * Math.cos(a),
        -0.046 + z * 0.043,
        0.203 * Math.sin(a),
        0.068,
        0.011,
        0.036,
        10,
      ).rotation.y = -a;
    }
  }
  disk(handle, lightGold, 0, 0.067, 0, 0.109, 0.131, 0.163, 12).scale.z = 0.54;
  return handle;
}
export function saya(parent: T.Group) {
  const scabbard = group(parent, 1.631, -3.609, 0.469);
  scabbard.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    new T.Vector3(0.547, -0.414, -0.891).normalize(),
  );
  const path = (t: number): XYZ => [0.139 * t * t, 3.546 * t, -0.098 * t * t];
  const rail = Array.from({ length: 10 }, (_, i) => path(i / 9));
  strand(scabbard, "~#10151f", rail, [0.182, 0.174, 0.162, 0.157, 0.147], 0.795, 34, 14);
  for (const s of [-1, 1]) {
    seam(
      scabbard,
      s < 0 ? oldGold : ore,
      (t) => {
        const [x, y, z] = path(t);
        return [x + 0.115 * s, y, z - 0.087];
      },
      0.014,
      39,
    );
  }
  for (const [t, h] of [
    [0.031, 0.15],
    [0.291, 0.126],
    [0.329, 0.046],
    [0.78, 0.084],
    [0.949, 0.035],
    [0.986, 0.128],
  ]) {
    const [x, y, z] = path(t);
    const r = 0.191 - 0.028 * t;
    disk(scabbard, oldGold, x, y, z, r, r, h, 18).scale.z = 0.881;
  }
  for (let i = 0; i < 11; i++) {
    const [x, y, z] = path(0.126 + i * 0.0121);
    disk(scabbard, i % 2 ? red : orange, x, y, z, 0.198, 0.197, 0.038, 16).scale.z = 0.855;
  }
  const handle = tsuka(scabbard);
  return handle;
}
// A second, fully articulated saya for the table sword. The inside of
// the throat is dark, with a gilt edge that stays visible after the draw.
export function lacqueredSaya(item: T.Group) {
  const tube = group(item, 0, guard, 0);
  const path = (u: number): XYZ => [bend * u * u, (bladeLength + 0.11) * u, 0];
  strand(
    tube,
    midnight,
    Array.from({ length: 18 }, (_, i) => path(i / 17)),
    [0.174, 0.169, 0.162, 0.148, 0.142],
    0.765,
    39,
    14,
  );
  for (const side of [-1, 1])
    seam(
      tube,
      side === 1 ? oldGold : ore,
      (t) => {
        const [x, y] = path(t);
        return [x + 0.095 * side, y, 0.082];
      },
      0.012,
      31,
    );
  for (const [u, h] of [
    [0.021, 0.12],
    [0.271, 0.042],
    [0.308, 0.061],
    [0.804, 0.035],
    [0.935, 0.047],
    [0.984, 0.105],
  ]) {
    const [x, y, z] = path(u);
    const r = 0.193 - 0.024 * u;
    const band = disk(tube, oldGold, x, y, z, r, r, h, 18);
    band.rotation.z = -Math.atan2(2 * bend * u, bladeLength + 0.11);
    band.scale.z = 0.799;
  }
  disk(tube, outline, 0, 0.001, 0, 0.15, 0.15, 0.012, 21).scale.z = 0.63;
  for (let i = 0; i < 9; i++) {
    const [x, y, z] = path(0.076 + i * 0.014);
    disk(tube, i % 2 ? red : orange, x, y, z, 0.191, 0.192, 0.042, 15).scale.z = 0.803;
  }
  for (const u of [0.445, 0.672]) {
    const [x, y] = path(u);
    kiku(tube, x, y, 0.13, 0.115, 7);
  }
  return tube;
}
export function katana(node: T.Group) {
  const steel = group(node, -0.409, 0.119, -0.039);
  tsuka(steel, 1.04);
  blade(steel, bladeLength, false);
  const tail = cord(steel, 0, -1.132, 0, 0.761);
  return (age: number, s: Cue) => {
    // The entire blade, from pommel to point, follows its socket.
    tail.rotation.z = -(0.177 * s.show + 0.074 * s.play) + 0.098 * Math.cos(4.44 * age);
  };
}
export function kunai(node: T.Group) {
  const ring = group(node, -0.157, -0.091, 0.084);
  const iron = group(ring, 0, 0.942, 0);
  hoop(ring, outline, 0, 0, 0, 0.161, 0.043, 28);
  hoop(ring, oldGold, 0, 0, 0.039, 0.159, 0.014, 28);
  binding(iron, 0.742, 0.078, true);
  disk(iron, ore, 0, -0.047, 0, 0.104, 0.104, 0.097, 12);
  blade(iron, 1.057, true);
  for (const s of [-1, 1]) {
    const crest = group(iron, 0, 0.163, 0.086 * s);
    crest.rotation.y = s < 0 ? Math.PI : 0;
    kiku(crest, 0, 0, 0, 0.066, 6);
  }
  const ribbon = cord(ring, 0.015, 0.29, 0.03, 0.87);
  return (_: number, s: Cue) => {
    ribbon.rotation.z = -ring.rotation.z + Math.sin(s.elapsed * 6.23) * 0.45;
  };
}
