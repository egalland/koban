import * as T from "three";
import { group, turn, type XYZ } from "./form";
import { smith, lightGold, oldGold, outline, kiku } from "./engraving";
import { fabric, tube, seam, bands, bolt, orange, ivory, red, midnight, ore, type Fabrics } from "./tailor";
import { cord } from "./regalia";
import { radius } from "./brush";

const { strand, ball, hoop, disk } = smith;
export const floor = -9.52;
const straw = "*#c88638",
  woven = "*#ebaf57",
  tabi = "*#d5bb94";
function sandal(foot: T.Group, s: number) {
  // The heel, split toe and instep sit above three layers of braided straw.
  const sole = (u: number, v: number, add = 0): XYZ => {
    const a = turn * (u - 0.5),
      ca = Math.cos(a),
      sa = Math.sin(a);
    const w = 0.429 + 0.049 * ca + 0.031 * Math.sin(2 * a) * s + add;
    return [
      w * sa + 0.045 * s * ca,
      -0.469 - v * 0.15 + 0.089 * Math.max(ca, 0) ** 4,
      0.323 + (0.827 + add) * ca,
    ];
  };
  fabric(foot, straw, sole, 38, 5);
  for (const v of [0, 0.5, 1])
    seam(foot, v === 0.5 ? woven : outline, (u) => sole(u, v), v === 0.5 ? 0.046 : 0.022, 47);
  for (let i = 0; i < 42; i++) {
    const u = i / 42;
    seam(
      foot,
      i % 3 === 0 ? ivory : woven,
      (v) => sole(u + 0.017 * v, 0.144 + 0.71 * v, 0.042 * Math.sin(v * Math.PI) + 0.014),
      0.018,
      5,
    );
  }
  for (const v of [0, 1])
    fabric(
      foot,
      v === 1 ? "*#8c4921" : straw,
      (u, t) => {
        const [x, y, z] = sole(u, v);
        return [x * t, y * t + (-0.469 - v * 0.15) * (1 - t), 0.323 + (z - 0.323) * t];
      },
      36,
      3,
    );
  ball(foot, tabi, 0, -0.277, 0.129, 0.392, 0.264, 0.549, 21);
  ball(foot, tabi, -s * 0.198, -0.295, 0.735, 0.183, 0.182, 0.399, 19);
  ball(foot, tabi, s * 0.129, -0.283, 0.657, 0.304, 0.194, 0.446, 19);
  strand(
    foot,
    "*#f2dfbe",
    [
      [0, 0.165, -0.08],
      [0, -0.057, 0.05],
      [0, -0.146, 0.421],
      [0, -0.246, 0.761],
    ],
    [0.293, 0.33, 0.324, 0.254],
    0.739,
    13,
    16,
  );
  for (const side of [-1, 1]) {
    const thong: XYZ[] = [
      [-0.071 * s, -0.308, 1.08],
      [-0.046 * s, -0.122, 0.832],
      [0.181 * side, -0.05, 0.519],
      [0.374 * side, -0.177, 0.194],
      [0.404 * side, -0.492, -0.018],
    ];
    strand(foot, outline, thong, 0.087, 0.96, 15, 7);
    strand(
      foot,
      red,
      thong.map(([x, y, z]) => [x, y + 0.035, z + 0.012] as XYZ),
      0.076,
      0.959,
      15,
      8,
    );
    strand(
      foot,
      ivory,
      thong.map(([x, y, z]) => [x + 0.038 * side, y + 0.084, z + 0.036] as XYZ),
      0.021,
      1,
      16,
      6,
    );
  }
  for (const k of [1, -1]) {
    strand(
      foot,
      woven,
      [
        [k * 0.318, -0.427, -0.19],
        [k * 0.328, -0.14, -0.191],
        [k * 0.221, 0.027, -0.085],
        [-k * 0.25, 0.221, 0.214],
      ],
      [0.048, 0.052, 0.041, 0.046],
      1,
      13,
      6,
    );
  }
}
export function gaiters(actor: T.Group, kit: Fabrics, s: number) {
  const thigh = group(actor),
    shin = group(actor),
    foot = group(actor, s * 1.127, floor + 0.619, s < 0 ? 0.286 : -0.178);
  const pants = tube(
    thigh,
    kit.cloth,
    0.417,
    -2.61,
    [0.523, 0.666, 0.81, 0.861, 0.859, 0.818, 0.807, 0.711, 0.516, 0.506],
    0.966,
    1.931,
    63,
    23,
  );
  for (let i = 0; i < 12; i++) {
    const u = i / 12;
    strand(
      thigh,
      "=#101727",
      Array.from({ length: 11 }, (_, j) => pants.at(u + 0.011 * Math.sin(j * 0.42 + i), j * 0.096, 0.008)),
      [0.008, 0.023, 0.012, 0.027, 0.014, 0.002],
      1,
      14,
      5,
    );
  }
  for (const [v, c] of [
    [0.892, midnight],
    [0.914, oldGold],
    [0.946, red],
  ] as const)
    pants.rim(v, c, 0.03, 0.021);
  ball(shin, midnight, 0, -0.012, 0.013, 0.539, 0.436, 0.466, 15);
  const h = tube(
    shin,
    kit.cloth,
    0.058,
    -2.461,
    [0.493, 0.442, 0.442, 0.422, 0.343, 0.315, 0.311, 0.329],
    1,
    0.654,
    43,
    16,
  );
  // Overlapping black and indigo shin splints lined with gold.
  for (let i = -2; i <= 2; i++) {
    const plate = (u: number, v: number, r = 0): XYZ => {
      const a = i * 0.553 + (u - 0.5) * 0.546;
      const w = radius([0.527, 0.504, 0.449, 0.404, 0.381], v) + r + 0.044 * Math.sin(u * Math.PI);
      return [
        w * Math.sin(a),
        -0.166 - 0.257 * Math.abs(i) * 0.45 - v * (1.89 - 0.116 * Math.abs(i)) + 0.071 * Math.cos(u * turn),
        w * Math.cos(a),
      ];
    };
    fabric(shin, i % 2 ? kit.black : kit.plates, plate, 10, 8);
    for (const a of [0, 1]) seam(shin, ore, (t) => plate(a, t, 0.006), 0.015, 10);
    for (const a of [0.07, 0.917]) bolt(shin, plate(0.5, a, 0.008), 0.044);
    seam(shin, midnight, (u) => plate(u, 0.986), 0.023, 8);
  }
  for (const [i, level] of [0.296, 0.707, 0.858, 0.933].entries()) {
    const at = (u: number) =>
      h.at(u, level + 0.017 * Math.sin(u * turn - 1.42), i === 0 ? 0.12 : i === 1 ? 0.121 : 0.029);
    seam(shin, outline, at, 0.073, 34);
    seam(
      shin,
      i === 2 ? oldGold : red,
      (u) => at(u).map((q, j) => (j === 1 ? q + 0.022 : q * 1.044)) as XYZ,
      0.048,
      34,
    );
  }
  // Knee cup, rounded across the front and bordered with scarlet lacing.
  for (let j = 1; j >= 0; j--) {
    const knee = (u: number, v: number): XYZ => {
      const a = (u - 0.5) * 2.956;
      const w = 0.507 + 0.057 * Math.sin(v * Math.PI) + 0.063 * j;
      return [
        Math.sin(a) * w,
        0.18 - 0.317 * j - 0.334 * v + 0.148 * (1 - 2 * v) * Math.cos(a),
        0.048 + Math.cos(a) * w,
      ];
    };
    fabric(shin, j ? kit.black : kit.plates, knee, 24, 5);
    for (const v of [0.005, 0.977]) seam(shin, v < 0.1 ? oldGold : ore, (u) => knee(u, v), 0.023, 22);
    for (let i = 0; i <= 6; i++) bolt(shin, knee((i + 1) / 8, 0.245), 0.029);
  }
  kiku(shin, 0, -0.059, 0.639, 0.171, 7);
  for (const s1 of [-1, 1]) {
    seam(
      shin,
      red,
      (v) => [0.295 * s1 * (1 - 2 * v), -0.39 - 1.298 * v, -0.397 - 0.074 * Math.sin(v * Math.PI)],
      0.026,
      12,
    );
    seam(
      shin,
      ivory,
      (v) => [0.251 * s1 * (1 - 2 * v), -1.744 - 0.325 * v, -0.329 - 0.047 * Math.sin(v * Math.PI)],
      0.02,
      9,
    );
  }
  sandal(foot, s);
  return { thigh, shin, foot };
}

function flap(body: T.Group, kit: Fabrics, a: number) {
  const joint = group(body, 0, -3.69, -0.056);
  joint.rotation.y = a;
  const n = 4;
  for (let i = n - 1; i >= 0; i--) {
    const tile = (u: number, v: number, add = 0): XYZ => {
      const level = i + v,
        t = (u - 0.5) * 0.739;
      const w = 1.417 + 0.081 * level + 0.043 * v + add;
      const d = 1.038 + 0.133 * level + 0.065 * v + add;
      const x = Math.sin(a + t) * w,
        z = Math.cos(a + t) * d;
      return [
        x * Math.cos(a) - z * Math.sin(a),
        -0.456 * level + 0.069 * Math.cos(t * 7) - 0.039 * Math.cos(a) * u + 0.01 * Math.sin(u * 7),
        x * Math.sin(a) + z * Math.cos(a),
      ];
    };
    fabric(joint, i === 0 || i === n - 1 ? kit.black : kit.plates, tile, 22, 6);
    for (const side of [0, 1]) {
      fabric(joint, midnight, (u, v) => tile(side, v, -0.081 * u), 3, 4);
      seam(joint, oldGold, (v) => tile(side, v), 0.016, 6);
    }
    fabric(joint, midnight, (u, v) => tile(u, 1, -v * 0.084), 12, 2);
    seam(joint, midnight, (u) => tile(u, 0.986), 0.036, 19);
    seam(joint, i === n - 1 ? lightGold : ore, (u) => tile(u, 0.951, 0.024), i === n - 1 ? 0.026 : 0.014, 17);
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.5) / 6;
      bolt(joint, tile(u, 0.179, 0.01), 0.025);
      if (k === 1 || k === 4) {
        for (const s of [-1, 1])
          seam(
            joint,
            (i + k) % 2 ? red : orange,
            (v) => tile(u + s * (0.024 + 0.018 * Math.sin(v * Math.PI)), v, 0.046),
            0.022,
            7,
          );
      }
    }
    if (i === n - 1) for (const u of [0.097, 0.903]) bolt(joint, tile(u, 0.664, 0.017), 0.053);
  }
  return joint;
}
export function sash(body: T.Group, kit: Fabrics) {
  const panels = Array.from({ length: 8 }, (_, k) => flap(body, kit, (k * turn) / 8));
  tube(body, kit.cloth, -2.91, -4.917, [1.311, 1.344, 1.375, 1.516, 1.58], 0.687, 0.721, 54, 10);
  const belt = bands(body, kit.crimson, -3.119, 0.789, 1.561, 1.086, 0.072, -0.021);
  for (const v of [0.007, 0.991]) {
    seam(body, midnight, (u) => belt(u, v), 0.068, 53);
    seam(body, oldGold, (u) => belt(u, v, 0.038), 0.033, 54);
  }
  for (let i = -1; i <= 1; i++) {
    const at = (u: number, v: number) =>
      belt(
        u,
        0.5 + 0.132 * i + 0.117 * Math.sin(u * turn) + 0.037 * Math.cos(26 * turn * u + v * Math.PI),
        0.093 + 0.026 * Math.sin(26 * turn * u + v * Math.PI),
      );
    seam(body, outline, (u) => belt(u, 0.5 + 0.132 * i + 0.117 * Math.sin(u * turn), 0.056), 0.077, 64);
    for (const j of [0, 1])
      strand(
        body,
        j ? orange : red,
        Array.from({ length: 105 }, (_, k) => at(k / 104, j)),
        0.043,
        1,
        136,
        6,
      );
  }
  const boss = group(body, -0.114, -3.442, 1.163);
  disk(boss, midnight, 0, 0, 0, 0.373, 0.373, 0.103, 34).rotation.x = Math.PI / 2;
  for (const r of [0.286, 0.346]) hoop(boss, oldGold, 0, 0, 0.068, r, 0.023, 31);
  kiku(boss, 0, 0, 0.087, 0.249, 11);
  const ties = [];
  for (const s of [-1, 1]) {
    strand(
      body,
      red,
      [
        [s * 0.21, -3.422, 1.148],
        [s * 0.49, -3.31, 1.22],
        [s * 0.569, -3.52, 1.198],
        [s * 0.28, -3.622, 1.23],
      ],
      0.075,
      1,
      18,
    );
    const tie = cord(body, s * 0.35, -3.527, 1.246, 2.38);
    ties.push(tie);
    // Folded obi tied at the back above the hanging plates.
    const loop = (t: number): XYZ => [
      s * (0.12 + 0.55 * Math.sin(t * Math.PI)),
      -3.38 + 0.211 * Math.cos(t * Math.PI),
      -1.228 - 0.232 * Math.sin(t * Math.PI),
    ];
    seam(body, outline, loop, 0.15, 18);
    seam(
      body,
      red,
      (t) => {
        const [x, y, z] = loop(t);
        return [x, y, z - 0.061];
      },
      0.136,
      25,
    );
    strand(
      body,
      red,
      [
        [s * 0.071, -3.519, -1.336],
        [s * 0.36, -3.96, -1.498],
        [s * 0.491, -4.317, -1.57],
        [s * 0.35, -4.65, -1.637],
      ],
      [0.104, 0.094, 0.086, 0.055],
      1,
      17,
      8,
    );
  }
  ball(body, red, 0, -3.424, -1.345, 0.246, 0.316, 0.257, 17);
  return { panels, ties };
}
