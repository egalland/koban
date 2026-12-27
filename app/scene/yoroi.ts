import * as T from "three";
import { group, studio, geometry, turn, type XYZ } from "./form";
const { strand, ball, box, disk, hoop, mesh, profile } = studio();
const gold = "+#f8b840",
  bronze = "+#ac6023",
  dark = "~#13172a",
  navy = "~#243252",
  black = "*#0e111a",
  red = "#bf2e18",
  scarlet = "#e74822",
  wine = "#71190e",
  sand = "*#f4d395";
function chrysanthemum(p: T.Object3D, x: number, y: number, z: number, r: number) {
  const flower = group(p, x, y, z);
  for (let i = 0; i < 10; i++) {
    const a = (turn * i) / 10;
    ball(
      flower,
      gold,
      r * 0.65 * Math.sin(a),
      r * 0.65 * Math.cos(a),
      0,
      r * 0.177,
      r * 0.422,
      r * 0.151,
      8,
    ).rotation.z = -a;
  }
  ball(flower, bronze, 0, 0, 0, r * 0.31, r * 0.31, r * 0.19, 12);
  ball(flower, gold, 0, 0, 0.01, r * 0.25, r * 0.25, r * 0.212, 12);
}
function ribbon(p: T.Object3D, s: number) {
  const knot = group(p, s * 1.181, -1.394, 0.657);
  knot.rotation.z = s * 0.187;
  for (const d of [-1, 1]) {
    const to: XYZ[] = [
      [0, -0.015, 0.113],
      [d * 0.231, 0.095, 0.086],
      [d * 0.337, -0.067, 0.096],
      [d * 0.225, -0.113, 0.113],
      [0, 0.008, 0.159],
    ];
    strand(knot, wine, to, 0.055, 1, 16);
    strand(
      knot,
      scarlet,
      to.map(([x, y, z]) => [x, y + 0.025, z + 0.029]),
      0.038,
      1,
      16,
    );
    strand(
      knot,
      red,
      [
        [d * 0.023, -0.01, 0.087],
        [d * 0.19, -0.186, 0.125],
        [d * 0.163, -0.29, 0.115],
        [d * 0.226, -0.399, 0.172],
      ],
      0.043,
    );
    ball(knot, gold, d * 0.226, -0.408, 0.172, 0.07);
    disk(knot, red, d * 0.232, -0.603, 0.158, 0.061, 0.123, 0.319, 14).rotation.z = d * 0.106;
    for (let j = 0; j < 4; j++)
      strand(
        knot,
        scarlet,
        [
          [d * 0.213 + j * 0.017, -0.456, 0.213],
          [d * 0.193 + j * 0.038, -0.62, 0.24],
          [d * 0.166 + j * 0.043, -0.773, 0.24],
        ],
        [0.004, 0.012, 0.007],
        1,
        4,
        5,
      );
  }
  ball(knot, wine, 0, 0, 0.143, 0.127);
  hoop(knot, scarlet, 0, -0.002, 0.224, 0.082, 0.041);
  ball(knot, red, 0, 0, 0.22, 0.059);
}
function weapon(p: T.Object3D) {
  const blade = group(p, 1.43, -1.46, -0.388);
  blade.rotation.z = -0.702;
  disk(blade, black, 0, 0.532, 0, 0.088, 0.081, 1.142, 14);
  for (let j = 0; j < 8; j++) {
    const y = 0.062 + j * 0.124;
    for (const s of [-1, 1]) box(blade, red, 0, y, 0, 0.19, 0.037, 0.179).rotation.z = s * 0.676;
  }
  disk(blade, gold, 0, 1.106, 0, 0.103, 0.106, 0.106);
  disk(blade, gold, 0, 0.012, 0, 0.312, 0.312, 0.067);
}
function sensu(p: T.Object3D) {
  const arm = group(p, -1.298, -1.876, 0.82);
  const fan = group(arm, 0, 0.073, 0.212);
  const n = 20,
    theta = 1.69;
  const point = (i: number, r: number): XYZ => {
    const a = theta * (i / n - 0.5);
    return [r * Math.sin(a), r * Math.cos(a), i % 2 ? 0.037 : 0];
  };
  for (let i = 0; i < n; i++) {
    const a = point(i, 0.476),
      b = point(i + 1, 0.476),
      c = point(i, 1.144),
      d = point(i + 1, 1.144);
    mesh(fan, geometry([...a, ...b, ...c, ...d], [0, 1, 2, 2, 1, 3]), i % 2 ? "*#f1bc60" : "*#ffd888");
    const u = point(i, 1.115),
      v = point(i + 1, 1.115);
    strand(fan, i % 2 ? wine : red, [u, v], 0.034, 0.9, 1, 6);
    strand(fan, gold, [point(i, 1.075), point(i + 1, 1.075)], 0.008, 0.9, 1, 4);
    strand(fan, bronze, [a, b], 0.014, 0.9, 1, 5);
    if (i % 2 === 0) strand(fan, black, [[0, -0.069, 0], point(i, 0.586)], [0.024, 0.012], 0.8, 2, 5);
  }
  for (const i of [0, n]) strand(fan, black, [[0, -0.093, 0], point(i, 1.172)], [0.035, 0.028], 1, 2, 7);
  ball(fan, "*#c53118", 0, 0.813, 0.038, 0.19, 0.19, 0.012, 26);
  for (let j = 0; j < 7; j++) {
    const h = 0.535 + j * 0.021;
    strand(
      fan,
      j % 2 ? dark : navy,
      [
        [-0.406 + j * 0.008, h - 0.167, 0.05],
        [-0.338, h - 0.065, 0.05],
        [-0.261, h + 0.006, 0.05],
        [-0.182, h, 0.05],
        [0.107, h - 0.038, 0.05],
        [0.314, h + 0.038, 0.05],
        [0.486, h - 0.069, 0.05],
      ],
      [0, 0.021, 0.022, 0.021, 0],
      0.46,
      18,
    );
  }
  ball(fan, gold, 0, 0, 0.023, 0.039);
  ball(arm, "#b8643b", -0.021, -0.078, 0.209, 0.204, 0.259, 0.14);
  for (let i = 0; i < 4; i++)
    ball(arm, "#cd8050", -0.073, -0.03 - i * 0.083, 0.333, 0.145, 0.061, 0.091, 14).rotation.z = -0.226;
  ball(arm, "#df955a", 0.059, -0.027, 0.387, 0.11, 0.08, 0.096, 14).rotation.z = 0.651;
  const cuff = group(arm, 0.017, -0.426, 0.129);
  disk(cuff, dark, 0, 0, 0, 0.278, 0.356, 0.439);
  for (let j = 0; j < 3; j++)
    disk(cuff, j ? bronze : gold, 0, 0.21 - j * 0.117, 0.009, 0.286 + j * 0.02, 0.292 + j * 0.02, 0.034);
  return { arm, fan };
}
export function armor(p: T.Object3D) {
  ball(p, "#994628", 0, -1.063, -0.118, 0.529, 0.621, 0.525);
  profile(p, dark, [
    [-2.63, 1.446, 0.75],
    [-1.956, 1.521, 0.744],
    [-1.523, 1.368, 0.653],
    [-1.131, 0.916, 0.533],
    [-0.939, 0.439, 0.392],
  ]);
  for (const s of [-1, 1]) {
    const collar = (u: number): XYZ[] => [
      [s * 0.522, -0.77, -0.064],
      [s * (0.722 + u), -1.071, 0.241],
      [s * (0.58 + u), -1.312, 0.53],
      [s * (0.19 + u), -1.726, 0.729],
      [s * (-0.151 + u), -2.084, 0.769],
    ];
    strand(p, black, collar(0.006), 0.243, 1, 18);
    strand(p, sand, collar(-0.114), 0.146, 1.17, 18);
    strand(p, red, collar(0.05), 0.162, 1.399, 18);
    strand(
      p,
      gold,
      collar(0.22).map(([x, y, z]) => [x, y, z + 0.168]),
      0.032,
      1,
      17,
    );
    strand(
      p,
      wine,
      collar(0.186).map(([x, y, z]) => [x, y, z + 0.178]),
      0.021,
      1,
      17,
    );
    const sleeve = group(p, s * 1.338, -1.268, 0.038);
    sleeve.rotation.z = s * 0.297;
    sleeve.rotation.y = s * 0.128;
    ball(sleeve, navy, 0, -0.436, 0, 0.708, 0.734, 0.567);
    for (let i = 0; i < 5; i++) {
      const l = group(sleeve, s * 0.068 * i, -0.232 * i, 0.103 + i * 0.014);
      const path = (v: number): XYZ[] => [
        [-s * 0.52, v - 0.169, 0.238],
        [-s * 0.26, v - 0.033, 0.412],
        [s * 0.075, v, 0.485],
        [s * 0.361, v - 0.057, 0.432],
        [s * 0.619, v - 0.2, 0.222],
      ];
      strand(l, black, path(0), 0.184, 0.92, 14);
      strand(
        l,
        i % 2 ? dark : navy,
        path(0.019).map(([x, y, z]) => [x, y, z + 0.069]),
        0.162,
        0.818,
        15,
      );
      for (const d of [-1, 1])
        strand(
          l,
          d < 0 ? bronze : gold,
          path(0.147 * d).map(([x, y, z]) => [x, y, z + 0.137]),
          i ? 0.018 : 0.034,
          1,
          17,
        );
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 0.153,
          y = 0.062 - x * x * 0.501;
        ball(l, gold, x, y, 0.677 - 0.677 * x * x, 0.031, 0.031, 0.023, 8);
        if (i > 0)
          box(l, j % 2 ? red : bronze, x, y - 0.102, 0.695 - 0.66 * x * x, 0.041, 0.087, 0.036).rotation.z =
            -x * 0.496;
      }
    }
    chrysanthemum(sleeve, s * 0.139, 0.008, 0.817, 0.139);
    ribbon(p, s);
  }
  for (let j = 0; j < 5; j++) {
    const y = -1.87 - j * 0.134;
    box(p, dark, 0, y, 0.76, 1.8, 0.14, 0.172);
    box(p, j % 2 ? bronze : red, 0, y + 0.044, 0.85, 1.78, 0.036, 0.047);
    for (let i = -5; i <= 5; i++) ball(p, gold, i * 0.157, y - 0.024, 0.86, 0.022, 0.024, 0.021, 7);
  }
  chrysanthemum(p, 0, -2.059, 0.929, 0.2);
  weapon(p);
  return sensu(p);
}
