import * as T from "three";
import { group, studio, geometry, clamp, turn, batch, type XYZ } from "./form";
import { armor } from "./yoroi";
const { strand, ball, profile, disk, hoop, mesh } = studio();
const skin = "#cc8052",
  sun = "#db8e59",
  flush = "#cc6542",
  warm = "#96432c",
  shade = "#74331e",
  ink = "*#311817";
const snow = "*#fff4d8",
  ivory = "*#eadabc",
  frost = "*#c8ad8e",
  slate = "*#877766",
  dark = "*#54423c";
const vermilion = "#bf2714",
  gold = "+#e49c36";
const sq = (a: number) => a * a;
const bump = (x: number, y: number, a: number, b: number, w: number, h: number) =>
  Math.exp(-sq((Math.abs(x) - a) / w) - sq((y - b) / h));
const wx = (y: number) =>
  Math.sqrt(Math.max(0.001, 1 - sq((y - 0.02) / 1.07))) * (0.948 - 0.14 * clamp((-y - 0.2) / 0.62));
const dz = (y: number) => 0.894 * Math.sqrt(Math.max(0.001, 1 - sq((y - 0.02) / 1.07)));
function mask(x: number, y: number, d: number) {
  const cheek = bump(x, y, 0.49, -0.16, 0.27, 0.25);
  const hollow = bump(x, y, 0.39, 0.118, 0.212, 0.12);
  const forehead = bump(x, y, 0.35, 0.3, 0.4, 0.122);
  const lips = bump(x, y, 0.09, -0.48, 0.46, 0.23);
  return (
    d * dz(y) +
    Math.max(0, d) *
      (0.118 * cheek -
        0.106 * hollow +
        0.064 * forehead +
        0.169 * lips +
        0.047 * bump(x, y, 0, 0.19, 0.16, 0.29))
  );
}
const z = (x: number, y: number) => mask(x, y, Math.sqrt(Math.max(0, 1 - sq(x / wx(y)))));
function headForm(h: T.Object3D) {
  const N = h.userData.compact ? 48 : 76,
    M = h.userData.compact ? 32 : 50,
    pts: number[] = [],
    tri: number[] = [],
    colors: number[] = [];
  for (let i = 0; i <= M; i++) {
    const y = (2.14 * i) / M - 1.05;
    for (let j = 0; j < N; j++) {
      const a = (j * turn) / N,
        x = wx(y) * Math.sin(a),
        d = Math.cos(a);
      pts.push(x, y, mask(x, y, d));
      const k = i * N + j,
        l = i * N + ((j + 1) % N);
      if (i) tri.push(k - N, l - N, k, l - N, l, k);
      const blush = bump(x, y, 0.575, -0.136, 0.253, 0.165) * Math.max(0, d);
      const ambient =
        1 -
        0.53 * bump(x, y, 0.32, 0.2, 0.34, 0.158) -
        0.55 * bump(x, y, 0, -0.418, 0.52, 0.11) -
        0.18 * bump(x, y, 0.685, -0.445, 0.1, 0.13) -
        0.28 * clamp((y - 0.54) * 3);
      colors.push(ambient * (1 + 0.2 * blush), ambient * (1 - 0.41 * blush), ambient * (1 - 0.51 * blush));
    }
  }
  mesh(h, geometry(pts, tri, colors), skin);
  const line = (c: string, xy: [number, number][], w: number, d = 0.01) =>
    strand(
      h,
      c,
      xy.map(([x, y]) => [x, y, z(x, y) + d]),
      [0, w, w * 0.9, 0],
      0.67,
    );
  for (const s of [-1, 1]) {
    const ear = group(h, s * 0.943, -0.105, 0);
    ear.rotation.y = s * 0.69;
    ear.rotation.z = -s * 0.18;
    ball(ear, skin, 0, 0, 0, 0.208, 0.31, 0.14);
    ball(ear, shade, 0, 0.029, 0.105, 0.15, 0.218, 0.048);
    ball(ear, sun, -s * 0.01, -0.2, 0.045, 0.125, 0.129, 0.114);
    strand(
      ear,
      flush,
      [
        [-s * 0.07, -0.105, 0.157],
        [s * 0.02, 0.07, 0.159],
        [s * 0.077, 0.15, 0.139],
        [s * 0.079, -0.069, 0.141],
      ],
      [0.018, 0.04, 0.027, 0.005],
      0.8,
    );
    ball(ear, warm, -s * 0.038, -0.014, 0.173, 0.058, 0.073, 0.03);
    // Outer eye, nose and laughter lines
    for (let i = 0; i < 3; i++) {
      const y = 0.085 - i * 0.033;
      line(
        i === 1 ? shade : warm,
        [
          [s * 0.589, y],
          [s * 0.675, y + 0.024 - i * 0.02],
          [s * 0.765, y + 0.044 - i * 0.046],
        ],
        0.0105,
      );
    }
    line(
      shade,
      [
        [s * 0.122, 0.048],
        [s * 0.199, -0.035],
        [s * 0.427, -0.073],
        [s * 0.658, 0.024],
      ],
      0.014,
    );
    line(
      sun,
      [
        [s * 0.172, -0.028],
        [s * 0.341, -0.081],
        [s * 0.55, -0.047],
        [s * 0.656, -0.007],
      ],
      0.022,
    );
    line(
      warm,
      [
        [s * 0.26, -0.097],
        [s * 0.427, -0.125],
        [s * 0.634, -0.067],
      ],
      0.0095,
    );
    line(
      shade,
      [
        [s * 0.345, -0.211],
        [s * 0.535, -0.277],
        [s * 0.622, -0.411],
        [s * 0.596, -0.519],
      ],
      0.018,
    );
    line(
      sun,
      [
        [s * 0.376, -0.207],
        [s * 0.542, -0.258],
        [s * 0.649, -0.392],
        [s * 0.634, -0.492],
      ],
      0.027,
    );
    line(
      warm,
      [
        [s * 0.617, -0.211],
        [s * 0.721, -0.29],
        [s * 0.717, -0.379],
      ],
      0.01,
    );
    line(
      shade,
      [
        [s * 0.052, 0.212],
        [s * 0.089, 0.339],
        [s * 0.182, 0.437],
      ],
      0.013,
    );
    ball(h, "*#7c3a26", s * 0.614, -0.179, z(0.614, -0.179) + 0.005, 0.014);
    ball(h, "*#8c4122", s * 0.651, -0.162, z(0.651, -0.162) + 0.005, 0.009);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.424 + i * 0.087;
    line(
      warm,
      [
        [-0.354 - i * 0.037, y + 0.02],
        [-0.177, y],
        [0.04, y - 0.026],
        [0.26, y + 0.011],
        [0.39, y + 0.035],
      ],
      0.008,
      0.004,
    );
    line(
      sun,
      [
        [-0.31, y - 0.008],
        [-0.12, y - 0.04],
        [0.12, y - 0.04],
        [0.33, y + 0.004],
      ],
      0.011,
      0.005,
    );
  }
  // Nose bridge with a wide, rounded tip and wings.
  profile(h, sun, [
    [-0.32, 0.006, 0.003, 1.043],
    [-0.299, 0.105, 0.073, 1.078],
    [-0.245, 0.19, 0.156, 1.057],
    [-0.17, 0.213, 0.197, 1.037],
    [-0.087, 0.167, 0.178, 0.989],
    [0.069, 0.12, 0.105, 0.939],
    [0.283, 0.078, 0.079, 0.902],
    [0.34, 0.002, 0.001, 0.869],
  ]);
  for (const s of [-1, 1]) {
    ball(h, flush, s * 0.176, -0.229, 1.011, 0.12, 0.091, 0.114);
    ball(h, ink, s * 0.15, -0.266, 1.108, 0.066, 0.032, 0.029).rotation.z = s * 0.27;
  }
  ball(h, "#e68c5c", -0.025, -0.155, 1.205, 0.083, 0.045, 0.022);
}
function eye(h: T.Object3D, s: number) {
  const root = group(h, s * 0.366, 0.091, 0.817);
  root.rotation.y = s * 0.268;
  root.rotation.z = s * 0.067;
  const lid = group(root);
  ball(lid, shade, 0, 0, 0, 0.259, 0.138, 0.101, 24);
  ball(lid, "#fff1c8", 0, 0, 0.016, 0.232, 0.119, 0.099, 26);
  const pupil = group(lid, -s * 0.026, 0, 0.106);
  ball(pupil, "*#291815", 0, 0.004, 0, 0.1, 0.108, 0.023);
  ball(pupil, "~#94521c", 0, 0, 0.009, 0.085, 0.086, 0.024);
  ball(pupil, "=#120f12", 0, 0.009, 0.021, 0.062, 0.078, 0.018);
  ball(pupil, "=#fff9e4", -0.028, 0.052, 0.043, 0.023, 0.023, 0.008, 10);
  ball(pupil, "=#ffd085", 0.043, -0.043, 0.038, 0.0095, 0.0095, 0.006, 8);
  strand(
    lid,
    ink,
    [
      [-s * 0.228, -0.028, 0.027],
      [-s * 0.143, 0.055, 0.098],
      [s * 0.057, 0.094, 0.112],
      [s * 0.214, 0.064, 0.057],
      [s * 0.279, 0.118, 0.041],
    ],
    [0.003, 0.022, 0.03, 0.021, 0],
    0.8,
    14,
  );
  strand(
    lid,
    skin,
    [
      [-s * 0.24, -0.066, 0.026],
      [-s * 0.068, -0.092, 0.101],
      [s * 0.105, -0.077, 0.091],
      [s * 0.235, 0.022, 0.024],
    ],
    [0.003, 0.027, 0.033, 0.004],
    1,
    12,
  );
  const closed = group(root);
  strand(
    closed,
    ink,
    [
      [-s * 0.233, -0.022, 0.031],
      [0, 0.023, 0.108],
      [s * 0.203, -0.006, 0.032],
      [s * 0.269, 0.052, 0.026],
    ],
    [0, 0.023, 0.018, 0],
  );
  const brow = group(root, 0, 0.207, 0.068);
  const arc = (start: number, bend: number, end: number, offset: number): XYZ[] => [
    [-s * 0.28, start, 0.05 + offset],
    [-s * 0.136, start + 0.01, 0.115 + offset],
    [s * 0.054, bend, 0.101 + offset],
    [s * 0.247, bend + 0.038, 0.032 + offset],
    [s * 0.398, end, -0.069 + offset],
  ];
  strand(brow, dark, arc(-0.051, 0.053, 0.107, -0.028), [0.019, 0.091, 0.098, 0.074, 0.002], 1.04, 18);
  strand(brow, ivory, arc(-0.024, 0.084, 0.162, 0.015), [0.018, 0.079, 0.093, 0.063, 0], 1.02, 18);
  strand(brow, snow, arc(-0.012, 0.107, 0.194, 0.053), [0.004, 0.039, 0.043, 0.029, 0.002], 0.94, 15);
  strand(brow, frost, arc(-0.051, 0.045, 0.111, 0.047), [0.017, 0.041, 0.046, 0.023, 0], 0.94, 15);
  strand(
    brow,
    snow,
    [
      [-s * 0.208, -0.008, 0.159],
      [-s * 0.04, 0.073, 0.201],
      [s * 0.123, 0.164, 0.147],
      [s * 0.238, 0.212, 0.039],
    ],
    [0.004, 0.031, 0.023, 0],
  );
  return { root, brow, pupil, lid, closed };
}
function hair(h: T.Object3D) {
  ball(h, dark, 0, 0.28, -0.255, 1.004, 0.962, 0.842, 34);
  ball(h, slate, 0, 0.6, -0.275, 0.926, 0.716, 0.856, 32);
  for (let i = -5; i <= 5; i++) {
    const a = i / 5;
    strand(
      h,
      i % 2 ? frost : ivory,
      [
        [a * 0.578, 0.779, 0.469],
        [a * 0.487, 1.023, 0.412],
        [a * 0.362, 1.17, 0.304],
        [a * 0.17, 1.242, -0.089],
      ],
      [0.082, 0.12, 0.099, 0.056],
      1.29,
      11,
      8,
    );
    strand(
      h,
      i % 2 ? ivory : snow,
      [
        [a * 0.591, 0.829, 0.563],
        [a * 0.47, 1.028, 0.523],
        [a * 0.345, 1.164, 0.413],
        [a * 0.184, 1.216, 0.073],
      ],
      [0.008, 0.025, 0.02, 0.004],
      1.19,
      9,
      6,
    );
  }
  for (const s of [-1, 1]) {
    const lock = (c: string, points: XYZ[], r: number[], depth = 1) =>
      strand(
        h,
        c,
        points.map(([x, y, z]) => [x * s, y, z]),
        r,
        depth,
        16,
        10,
      );
    for (let j = 0; j < 7; j++) {
      const a = j / 6,
        l: XYZ[] = [
          [0.02 + 0.415 * a, 0.826 - 0.019 * a, 0.617 - 0.112 * a],
          [0.32 + 0.331 * a, 1.011 - 0.266 * a, 0.551 - 0.129 * a],
          [0.668 + 0.195 * a, 0.99 - 0.502 * a, 0.343 + 0.07 * a],
          [0.809 + 0.225 * a, 0.724 - 0.556 * a, 0.059 + 0.08 * a],
          [0.579 + 0.559 * a, 0.39 - 0.413 * a, -0.349 + 0.181 * a],
        ];
      lock(j % 2 ? frost : ivory, l, [0.053, 0.168, 0.201, 0.172, 0.003], 0.84);
      lock(
        j % 2 ? ivory : snow,
        l.map(([x, y, z]) => [x + 0.026, y + 0.014, z + 0.117]),
        [0.022, 0.066, 0.098, 0.066, 0],
      );
      lock(
        slate,
        l.map(([x, y, z]) => [x + 0.021, y - 0.006, z + 0.177]),
        [0, 0.011, 0.018, 0.009, 0],
      );
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.296 - i * 0.079;
      lock(
        i % 2 ? frost : ivory,
        [
          [0.729, y + 0.331, 0.403],
          [0.874, y + 0.159, 0.403],
          [0.966, y - 0.101, 0.206],
          [0.764 + i * 0.03, y - 0.411, 0.391],
        ],
        [0.02, 0.099, 0.098, 0.0],
      );
      lock(
        snow,
        [
          [0.829, y + 0.247, 0.467],
          [0.947, y + 0.094, 0.322],
          [1.046, y - 0.038, 0.177],
          [1.194, y - 0.032, -0.062],
        ],
        [0, 0.021, 0.046, 0.0],
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = i / 4;
      lock(
        i % 2 ? slate : frost,
        [
          [0.78, 0.008, -0.227],
          [0.883, -0.298, -0.177],
          [0.974 - a * 0.16, -0.64, -0.25 + a * 0.5],
          [1.04 - a * 0.22, -0.712 - a * 0.314, -0.28 + a * 0.54],
        ],
        [0.067, 0.181, 0.095, 0],
      );
    }
    lock(
      snow,
      [
        [0.006, 0.816, 0.644],
        [0.183, 1.007, 0.706],
        [0.463, 1.093, 0.611],
        [0.745, 1.046, 0.473],
        [0.946, 0.855, 0.57],
      ],
      [0.011, 0.039, 0.027, 0.022, 0],
    );
    lock(
      frost,
      [
        [0.014, 0.793, 0.601],
        [0.134, 0.93, 0.703],
        [0.395, 0.933, 0.733],
        [0.698, 0.799, 0.532],
      ],
      [0.001, 0.048, 0.057, 0],
    );
    lock(
      snow,
      [
        [0.044, 0.819, 0.644],
        [0.244, 0.993, 0.716],
        [0.571, 0.971, 0.633],
        [0.76, 0.856, 0.597],
      ],
      [0, 0.006, 0.009, 0],
    );
  }
  const top = group(h, 0.008, 1.235, -0.215);
  top.rotation.z = -0.109;
  ball(top, slate, 0, 0.316, -0.019, 0.496, 0.333, 0.395, 26);
  for (let i = 0; i < 14; i++) {
    const t = (i * turn) / 14,
      a = Math.cos(t),
      b = Math.sin(t);
    strand(
      top,
      [ivory, frost, snow][i % 3],
      [
        [a * 0.19, 0.084, b * 0.176],
        [a * 0.353, 0.186, b * 0.287],
        [a * 0.413, 0.415 + 0.042 * b, b * 0.326],
        [a * 0.264, 0.545 + 0.03 * b, b * 0.216],
        [a * 0.032, 0.579, b * 0.037],
      ],
      [0.07, 0.128, 0.116, 0.126, 0.041],
      1,
      15,
    );
  }
  for (let i = 0; i < 4; i++) {
    const ring = hoop(top, i % 2 ? vermilion : "#9c2413", 0, 0.035 + i * 0.043, 0, 0.334 - i * 0.008, 0.047);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.y = 0.108 - i * 0.047;
  }
  const ties = group(top, 0.273, 0.11, -0.028);
  for (let i = 0; i < 2; i++) {
    strand(
      ties,
      vermilion,
      [
        [0, 0, 0],
        [0.281, 0.073 - 0.07 * i, 0],
        [0.497, -0.08 - 0.111 * i, -0.041],
        [0.911 - 0.133 * i, -0.249 - 0.257 * i, -0.083],
      ],
      [0.037, 0.039, 0.031, 0.016],
      1,
      14,
    );
    const x = 0.906 - 0.133 * i,
      y = -0.245 - 0.257 * i;
    ball(ties, gold, x, y, -0.079, 0.054);
    const tassel = disk(ties, vermilion, x + 0.074, y - 0.071, -0.081, 0.039, 0.088, 0.193, 10);
    tassel.rotation.z = 0.828;
  }
  return ties;
}
function beard(h: T.Object3D) {
  const jaw = group(h, 0, -0.571, 0.827);
  const whiskers = group(h, 0, -0.33, 1.015);
  const goatee = group(jaw, 0, -0.069, 0);
  for (const s of [-1, 1]) {
    // Side tufts lead into an overlapping carved beard.
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      strand(
        h,
        i % 2 ? slate : ivory,
        [
          [s * (0.848 - 0.052 * t), -0.2, 0.302 + 0.14 * t],
          [s * (0.787 - 0.14 * t), -0.492, 0.417 + 0.173 * t],
          [s * (0.789 - 0.23 * t), -0.787, 0.411 + 0.289 * t],
          [s * (0.419 - 0.24 * t), -1.104, 0.666 + 0.12 * t],
        ],
        [0.008, 0.11, 0.115, 0.008],
        1.09,
        15,
      );
    }
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        w = 0.055 + t * 0.516,
        k = Math.sin(i * 3.3 + s) * 0.052;
      const path: XYZ[] = [
        [s * w, 0.112 + t * 0.096 + k, 0.034 - 0.228 * t],
        [s * w * 1.189 + 0.028, -0.166, 0.109 - 0.163 * t],
        [s * w * 1.016 + 0.069, -0.386 + k, 0.161 - 0.178 * t],
        [s * w * 0.965 - 0.015, -0.617 + 0.144 * t + k, 0.26 - 0.195 * t],
        [s * w * 0.853 - 0.163, -1.032 + 0.352 * t + 2 * k, 0.369 - 0.119 * t],
      ];
      strand(goatee, i % 2 ? frost : ivory, path, [0.017, 0.144, 0.171, 0.128, 0], 1.11, 19, 10);
      strand(
        goatee,
        i % 2 ? ivory : snow,
        path.map(([x, y, z]) => [x + 0.023 * s, y, z + 0.139]),
        [0, 0.045, 0.066, 0.059, 0],
        1.06,
        17,
      );
      strand(
        goatee,
        slate,
        path.map(([x, y, z]) => [x - 0.04 * s, y, z + 0.185]),
        [0, 0.006, 0.01, 0.004, 0],
        0.77,
        14,
        5,
      );
    }
    const curl = (a: number, d: number): XYZ[] => [
      [s * 0.004, a + 0.016, 0.069 + d],
      [s * 0.187, a + 0.005, 0.128 + d],
      [s * 0.441, a - 0.059, 0.081 + d],
      [s * 0.709, a - 0.054, -0.074 + d],
      [s * 0.867, a + 0.047, -0.154 + d],
      [s * 0.909, a + 0.202, -0.222 + d],
    ];
    strand(whiskers, dark, curl(-0.035, -0.028), [0.047, 0.118, 0.113, 0.083, 0.051, 0], 1.1, 22);
    strand(whiskers, ivory, curl(0.003, 0.012), [0.044, 0.106, 0.102, 0.069, 0.043, 0], 1.32, 22);
    strand(whiskers, snow, curl(0.041, 0.077), [0.014, 0.048, 0.046, 0.031, 0.021, 0], 1.3, 18);
    strand(whiskers, frost, curl(-0.018, 0.11), [0.011, 0.032, 0.043, 0.029, 0.018, 0], 1, 17);
    strand(whiskers, snow, curl(-0.049, 0.101), [0.014, 0.023, 0.02, 0.017, 0.007, 0], 1, 15);
  }
  ball(goatee, ivory, 0, -0.207, 0.042, 0.489, 0.326, 0.168);
  return { whiskers, jaw, goatee };
}
function mouth(h: T.Object3D) {
  const lips = group(h, 0, -0.457, 1.009);
  ball(lips, "*#7a3226", 0, 0, 0, 0.344, 0.1, 0.045);
  ball(lips, "=#39161a", 0, 0.01, 0.012, 0.314, 0.087, 0.042);
  strand(
    lips,
    "=#fff0d0",
    [
      [-0.277, 0.044, 0.032],
      [-0.116, 0.034, 0.058],
      [0.152, 0.036, 0.055],
      [0.277, 0.044, 0.03],
    ],
    [0, 0.019, 0.018, 0],
    0.46,
  );
  ball(lips, "=#c4574b", 0, -0.053, 0.051, 0.157, 0.022, 0.006);
  for (const s of [-1, 1]) {
    strand(
      h,
      ink,
      [
        [s * 0.16, -0.459, 1.045],
        [s * 0.316, -0.437, 1.023],
        [s * 0.439, -0.366, 0.94],
      ],
      [0.014, 0.019, 0.001],
    );
  }
  return lips;
}
export type Expression = {
  pose: number;
  talking: boolean;
  mood: number;
  tx: number;
  ty: number;
  quiet: boolean;
  phase: string;
};
const phonemes = [
  [0.315, 1.086],
  [0.081, 0.991],
  [1.21, 0.95],
  [0.94, 0.681],
  [0.479, 1.173],
  [0.74, 1],
  [0.298, 0.976],
  [0.473, 0.921],
  [0.572, 0.643],
];
export function genzo(p: T.Object3D, compact = false) {
  const actor = group(p);
  actor.userData.compact = compact;
  const body = group(actor);
  const head = group(body);
  const face = group(head, 0, 0, 0);
  headForm(face);
  const eyes = [eye(face, -1), eye(face, 1)];
  const ties = hair(face);
  const { whiskers, jaw, goatee } = beard(face);
  const lips = mouth(face);
  const { fan, arm } = armor(body);
  batch(actor);
  let now = 0,
    motion = 0,
    height = 0.22,
    width = 1,
    cycle = 0,
    blinking = 0,
    focus = 0,
    oldPhase = "",
    age = 0;
  const run = (time: number, state: Expression) => {
    const dt = Math.min(0.09, Math.max(0, time - now));
    now = time;
    if (state.phase !== oldPhase) {
      age = time;
      oldPhase = state.phase;
    }
    const { quiet, talking, pose, tx, ty, mood } = state;
    const mix = (a: number, b: number, s: number) => a + (b - a) * (1 - Math.exp(-dt * s));
    const [open, wide] = phonemes[pose] || phonemes[0];
    height = mix(height, open, 27);
    width = mix(width, wide, 28);
    motion = mix(motion, talking ? 1 : 0, 9);
    focus = mix(focus, quiet ? 0 : mood, 4);
    const t = quiet ? 0 : time,
      beat = motion * Math.sin(t * 5.89),
      tick = time - age;
    const nod = quiet ? 0 : (1 - Math.exp(-tick * 7)) * Math.exp(-tick * 1.47) * Math.sin(tick * 6.4);
    const loss = quiet || mood >= 0 ? 0 : clamp(tick * 4) * Math.exp(-tick * 0.934) * Math.sin(tick * 8.01);
    const flourish = quiet
      ? 0
      : mood > 0
        ? clamp(tick * 3) * Math.exp(-tick * 0.9)
        : state.phase === "bet"
          ? nod * 0.63
          : 0;
    const turn = quiet ? 0 : Math.sin(t * 0.782) * 0.039 + tx * 0.153 + loss * 0.279;
    body.position.y = quiet ? 0 : 0.027 * Math.sin(t * 2.35);
    body.rotation.z = 0.013 * Math.sin(t * 1.26);
    head.rotation.y = mix(head.rotation.y, 0.105 + turn + 0.055 * beat, 5);
    head.rotation.x = mix(
      head.rotation.x,
      0.027 + ty * 0.072 + beat * 0.041 + nod * 0.207 - 0.065 * focus + 0.025 * Math.sin(t * 1.28),
      7,
    );
    head.rotation.z = mix(
      head.rotation.z,
      -0.049 + 0.061 * Math.sin(t * 0.889) + 0.03 * beat + focus * 0.062,
      5,
    );
    ties.rotation.z = -0.07 + 0.085 * Math.sin(t * 2.84) + 0.078 * beat;
    lips.scale.set(width, height * 1.12, 1);
    lips.position.y = -0.463 - 0.057 * height;
    whiskers.position.y = -0.308 + height * 0.027;
    whiskers.rotation.z = beat * 0.021;
    jaw.position.y = -0.571 - height * 0.094;
    goatee.rotation.x = mix(goatee.rotation.x, -0.036 - 0.076 * height - 0.086 * nod - 0.034 * beat, 7);
    goatee.rotation.z = mix(goatee.rotation.z, turn * 0.34 + beat * 0.029, 4);
    if (t > cycle) {
      blinking = t;
      cycle = t + 2.291 + Math.sin(t * 3.118) * 0.927;
    }
    const blink = quiet ? 0 : Math.pow(clamp(1 - Math.abs(t - blinking - 0.084) / 0.106), 0.71);
    for (const [i, e] of eyes.entries()) {
      const s = i ? 1 : -1;
      e.pupil.position.x = -s * 0.029 + (quiet ? 0 : tx * 0.05);
      e.pupil.position.y = (quiet ? 0 : -ty * 0.023) + 0.007 * Math.sin(t * 0.811);
      e.closed.visible = blink > 0.81;
      e.lid.visible = !e.closed.visible;
      e.lid.scale.y = (1 - blink) * clamp(0.892 - 0.201 * focus + 0.118 * beat, 0.644, 1.05);
      e.brow.position.y =
        0.226 + s * 0.042 + 0.024 * Math.sin(t * 1.391 + s) + beat * 0.033 + height * 0.037 + nod * 0.108;
      e.brow.rotation.z = s * (-0.116 - 0.143 * focus - 0.076 * motion + 0.036 * Math.sin(t * 2.37));
    }
    arm.rotation.z = flourish * 0.196;
    fan.rotation.z =
      0.394 + flourish * 0.609 + beat * 0.094 + nod * 0.46 + focus * 0.172 + 0.033 * Math.sin(t * 1.067);
    arm.position.y = -1.876 + beat * 0.047 + nod * 0.11 + motion * 0.146 + focus * 0.18 + flourish * 0.517;
  };
  return { actor, run };
}
