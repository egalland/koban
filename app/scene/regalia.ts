import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { group, batch, studio, turn, type Ink, type XYZ } from "./form";
import { blocking } from "../../lib/interlude";

import type { presentation } from "../../lib/stagecraft";

export type Cue = ReturnType<typeof blocking> & {
  question?: string;
  unroll?: number;
  reading?: ReturnType<typeof presentation>;
};
export const shop = studio();
const { strand, hoop, mesh, disk, ball, box } = shop;
export const black = "~#22171d",
  lacquer = "~#a32113",
  fire = "~#e4411b",
  gold = "+#eca838",
  brass = "+#b26925",
  milk = "=#fff2c7",
  ivory = "*#eed199",
  ink = "=#24141a",
  blue = "~#13354a";
export const seat = new T.Vector3(-4.836, -3.707, 3.371);

export function bevel(
  p: T.Object3D,
  c: Ink,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.014,
) {
  const geo = new RoundedBoxGeometry(w, h, d, 1, Math.min(w / 2, h / 2, d / 2, r));
  if (!geo.index) geo.setIndex(Array.from({ length: geo.getAttribute("position").count }, (_, i) => i));
  return mesh(p, geo, c, x, y, z);
}
export function crest(root: T.Group, x: number, y: number, z: number, r: number, c: string) {
  for (let i = 0; i < 8; i++) {
    const a = (turn * i) / 8;
    ball(
      root,
      c,
      x + r * 0.61 * Math.sin(a),
      y + r * 0.61 * Math.cos(a),
      z,
      r * 0.162,
      r * 0.388,
      r * 0.052,
      10,
    ).rotation.z = -a;
  }
  ball(root, c, x, y, z, r * 0.181, r * 0.181, r * 0.072, 12);
}

// A woven knot and separate strands. Swing the joint, leaving the top fixed.
export function cord(parent: T.Object3D, x: number, y: number, z: number, scale: number) {
  const tie = group(parent, x, y, z);
  tie.scale.setScalar(scale);
  for (const s of [-1, 1]) {
    strand(
      tie,
      lacquer,
      [
        [0, 0, 0],
        [0.028 * s, -0.072, 0.009],
        [0.034 * s, -0.142, 0],
        [0, -0.18, 0.007],
      ],
      0.013,
      1,
      9,
      6,
    );
    strand(
      tie,
      fire,
      [
        [0, 0, 0.009],
        [0.022 * s, -0.062, 0.018],
        [0.027 * s, -0.132, 0.017],
        [0, -0.18, 0.017],
      ],
      0.004,
      1,
      8,
      4,
    );
  }
  ball(tie, gold, 0, -0.193, 0, 0.043, 0.048, 0.045, 12);
  ball(tie, black, 0, -0.234, 0, 0.052, 0.036, 0.051, 12);
  disk(tie, gold, 0, -0.239, 0, 0.057, 0.058, 0.031, 16);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * turn,
      x = Math.sin(a),
      z = Math.cos(a);
    strand(
      tie,
      i % 4 === 0 ? "~#6a130d" : i % 3 === 0 ? fire : lacquer,
      [
        [x * 0.023, -0.247, z * 0.023],
        [x * 0.051, -0.32, z * 0.045],
        [x * 0.053 + 0.021, -0.408, z * 0.054],
        [x * 0.071 + 0.063, -0.52 + 0.036 * Math.cos(i * 13.8), z * 0.051 + 0.014],
      ],
      [0.021, 0.023, 0.022, 0.012],
      0.85,
      7,
      5,
    );
  }
  disk(tie, brass, 0, -0.271, 0, 0.056, 0.059, 0.014, 16);
  return tie;
}
export function pedestal(root: T.Group) {
  const d = group(root, seat.x, seat.y, seat.z);
  const ledge = (y: number, w: number, h: number, c: string, depth: number, rad = 0.012) =>
    bevel(d, c, 0, y, 0, w, h, depth, rad);
  ledge(-1.599, 0.904, 0.847, black, 0.533, 0.052);
  ledge(-0.874, 0.926, 0.735, "~#410f11", 0.573, 0.04);
  ledge(-0.846, 0.859, 0.66, lacquer, 0.601, 0.04);
  // Stepped lacquer, with a bronze runner and a sloping vermilion apron.
  for (const [y, w, h, c, depth] of [
    [-0.577, 1.06, 0.049, ink, 0.674],
    [-0.55, 1.104, 0.031, brass, 0.707],
    [-0.494, 1.17, 0.094, lacquer, 0.74],
    [-0.447, 1.19, 0.019, fire, 0.747],
    [-0.408, 1.241, 0.071, black, 0.766],
    [-0.369, 1.211, 0.018, gold, 0.752],
    [-0.353, 1.162, 0.018, "~#652216", 0.71],
    [-1.104, 1.009, 0.055, lacquer, 0.652],
    [-1.147, 1.067, 0.039, gold, 0.701],
    [-1.198, 1.12, 0.071, black, 0.746],
    [-1.263, 1.033, 0.073, lacquer, 0.658],
  ] as const)
    ledge(y, w, h, c, depth, 0.021);
  for (const s of [-1, 1]) {
    bevel(d, lacquer, s * 0.33, -1.597, 0.277, 0.167, 0.736, 0.082, 0.021);
    for (const n of [-1, 1]) box(d, brass, s * 0.33 + n * 0.058, -1.597, 0.321, 0.014, 0.698, 0.012);
    bevel(d, black, s * 0.419, -0.846, 0.298, 0.078, 0.547, 0.062, 0.015);
    box(d, gold, s * 0.398, -0.846, 0.331, 0.013, 0.542, 0.008);
    // Fitted protectors with chiselled corner scrolls.
    for (const a of [-1, 1]) {
      const y = -0.842 + a * 0.202;
      bevel(d, gold, s * 0.417, y, 0.33, 0.111, 0.092, 0.03);
      bevel(d, brass, s * 0.353, y, 0.326, 0.098, 0.052, 0.027);
      ball(d, ink, s * 0.419, y, 0.351, 0.023, 0.023, 0.009, 10);
      ball(d, gold, s * 0.419, y, 0.36, 0.013, 0.013, 0.008, 10);
      const path: XYZ[] = [
        [0.383 * s, y, 0.35],
        [0.28 * s, y - 0.013 * a, 0.35],
        [0.216 * s, y - 0.056 * a, 0.349],
        [0.241 * s, y - 0.123 * a, 0.341],
        [0.312 * s, y - 0.114 * a, 0.344],
        [0.305 * s, y - 0.074 * a, 0.343],
        [0.282 * s, y - 0.081 * a, 0.344],
      ];
      strand(d, brass, path, 0.018, 0.69, 17, 5);
      strand(
        d,
        gold,
        path.map(([x, y, z]) => [x, y + 0.006, z + 0.008]),
        0.009,
        0.56,
        17,
        5,
      );
    }
    bevel(d, gold, s * 0.535, -0.494, 0.37, 0.075, 0.108, 0.029);
    for (let i = 0; i < 5; i++) {
      const x = (0.469 - 0.093 * i) * s;
      ball(d, gold, x, -0.494, 0.373, 0.018, 0.018, 0.013, 8);
      box(d, brass, x, -0.409, 0.389, 0.021, 0.021, 0.007).rotation.z = Math.PI / 4;
    }
    // Rear arm and front hook cradle the edge of the actual kōban.
    strand(
      d,
      brass,
      [
        [0.17 * s, -0.35, -0.118],
        [0.194 * s, -0.196, -0.124],
        [0.18 * s, -0.084, -0.116],
        [0.159 * s, -0.057, -0.122],
      ],
      [0.053, 0.046, 0.026, 0.004],
    );
    strand(
      d,
      gold,
      [
        [0.254 * s, -0.361, 0.087],
        [0.203 * s, -0.325, 0.078],
        [0.16 * s, -0.298, 0.066],
        [0.149 * s, -0.244, 0.059],
      ],
      [0.036, 0.035, 0.025, 0.019],
      1,
      12,
    );
    ball(d, gold, 0.149 * s, -0.244, 0.059, 0.029);
    ball(d, milk, 0.14 * s, -0.234, 0.081, 0.009, 0.009, 0.008, 8);
  }
  for (const [c, z, r] of [
    [brass, 0.317, 0.224],
    [black, 0.326, 0.211],
    [lacquer, 0.333, 0.19],
    [ink, 0.339, 0.166],
  ] as const)
    disk(d, c, 0, -0.841, z, r, r, 0.021, 44).rotation.x = Math.PI / 2;
  for (let i = 0; i < 20; i++) {
    const a = (i * turn) / 20;
    ball(d, gold, 0.182 * Math.sin(a), -0.841 + 0.182 * Math.cos(a), 0.348, 0.012, 0.012, 0.009, 8);
  }
  hoop(d, gold, 0, -0.841, 0.349, 0.156, 0.008, 36);
  crest(d, 0, -0.841, 0.351, 0.134, gold);
  d.visible = false;
  batch(d);
  return d;
}
