import * as T from "three";
import { group, geometry, type XYZ } from "./form";
import { radius, series } from "./brush";
import type { Fibres } from "./fibres";

// A nape-to-knot comb. Each meridian has its own pitch behind the ear.
// The continuous undercoat follows the skull below the big sculpted locks.
const h = [-0.858, -0.712, -0.543, -0.318, -0.075, 0.184, 0.441, 0.69, 0.916, 1.116, 1.247, 1.338];
const w = [0.29, 0.587, 0.736, 0.85, 0.951, 1.008, 1.015, 0.968, 0.851, 0.692, 0.498, 0.333];
const d = [0.32, 0.497, 0.642, 0.71, 0.745, 0.791, 0.804, 0.763, 0.672, 0.516, 0.397, 0.264];
function meridian(u: number, t: number, extra = 0): XYZ {
  const sway = Math.sin(t * Math.PI);
  const a =
    u * (1.71 + 0.397 * Math.sin(Math.PI * t) - 0.266 * (1 - t)) +
    0.114 * Math.sin(6.7 * t + 0.69 + u * 1.52) * sway +
    0.071 * t;
  const r = extra + 0.014 * Math.sin(53 * u + 3 * t) + 0.006 * Math.sin(95 * u - 4.1 * t);
  const x = 0.09 * t ** 4 + (radius(w, t) + r) * Math.sin(a);
  const y = radius(h, t) + 0.122 * Math.abs(u) ** 3 * (1 - t) + 0.014 * Math.sin(u * 11 + 3.8 * t);
  const z = -0.34 - (radius(d, t) + r) * Math.cos(a);
  return [x, y, z];
}
export function backComb(head: T.Object3D, f: Fibres) {
  const small = !!head.userData.compact,
    R = series(19416);
  const pts: number[] = [],
    tri: number[] = [],
    uv: number[] = [],
    tones: number[] = [];
  const m = small ? 68 : 122,
    n = small ? 23 : 35;
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    for (let i = 0; i <= m; i++) {
      const u = (i / m) * 2 - 1;
      pts.push(...meridian(u, t));
      const q =
        0.755 + 0.037 * Math.cos(21.3 * u) - 0.114 * Math.pow(1 - t, 4) + 0.065 * Math.sin(t * 5 + u * 0.88);
      tones.push(q, 0.29, 0.198);
      uv.push(t, 4.17 * u + 0.08 * Math.sin(u * 11 + 4 * t));
      const k = j * (m + 1) + i;
      if (i && j) tri.push(k - m - 2, k - 1, k - m - 1, k - m - 1, k - 1, k);
    }
  }
  const geo = geometry(pts, tri, tones, uv);
  geo.setAttribute("comb", new T.BufferAttribute(new Float32Array(pts.length), 3));
  head.add(new T.Mesh(geo, f.mat));
  // Swept shell strands overlap like broad brush strokes. A second,
  // tighter set snakes across them and disappears under the red cord.
  for (let i = 0; i < 18; i++) {
    const a = (2 * (i + 0.48)) / 18 - 1;
    const start = 0.041 + R() * 0.108,
      p = R() * 3;
    const lock = (u: number, o: number, k: number) => {
      const points: XYZ[] = [];
      for (let j = 0; j <= 8; j++) {
        const s = j / 8,
          t = start + (1 - start) * s;
        points.push(
          meridian(
            u +
              (0.024 * Math.sin(5.1 * s + p) + 0.039 * Math.sin(2.8 * s + p * 0.69)) * Math.sin(s * Math.PI),
            t,
            o + 0.019 * Math.cos(p + s * 8.6) + k * Math.sin(3 * s),
          ),
        );
      }
      return points;
    };
    const a1 = 0.112 + R() * 0.043;
    f.lock(
      head,
      lock(a, -0.008, 0.014),
      [0.023, 0.102, a1, 0.145, 0.145, 0.111, 0.094, 0.069, 0.021],
      0.792,
      0.848 + R() * 0.186,
      0.748,
    );
    if (i % 3 !== 1)
      f.lock(
        head,
        lock(a + 0.045, 0.023, 0.039),
        [0.013, 0.064, 0.069, 0.061, 0.041, 0.016],
        0.8,
        0.873 + R() * 0.147,
        0.704,
      );
    if (!small || i % 2 === 0)
      f.wisp(head, lock(a - 0.013, 0.054, 0.084), 0.005 + R() * 0.005, i % 4 ? "=#fff4dc" : "=#695440");
  }
  // The loose skirt has a separate pivot and wind response. Anchor the
  // upper 30% under the comb so fast nods never open a bald seam.
  const falls = group(head, 0, -0.116, -0.573);
  const loose = group(falls, 0, 0.116, 0.573);
  const bundles = small ? 15 : 19;
  for (let i = 0; i < bundles; i++) {
    const u = (i / (bundles - 1) - 0.5) * 2;
    const curl = Math.sin(u * 2.83 + 0.24),
      side = Math.sin(u * 1.9);
    const depth = Math.cos(u * 1.64);
    const end = -1.341 + 0.289 * Math.abs(u) + 0.093 * Math.sin(5.43 * i) + 0.145 * R();
    const width = 0.097 + R() * 0.046;
    const roots = meridian(u * 0.865, 0.48, -0.114);
    const base = meridian(u * 0.882, 0.33 + 0.028 * Math.sin(i), -0.044);
    const mid = meridian(u * 0.904, 0.236 + 0.044 * Math.cos(4 * i), 0.057 + 0.026 * Math.cos(i));
    const sweep = 0.083 * Math.sin(3.43 * i) + 0.124 * side;
    const wave = 0.147 * Math.sin(2.42 * i);
    const line: XYZ[] = [
      roots,
      base,
      mid,
      [0.873 * side + 0.091 * curl, -0.651 + 0.085 * Math.sin(i), -0.351 - 0.661 * depth + 0.036 * wave],
      [
        0.984 * side + 0.044 * curl + 0.082 * wave,
        -0.841 + 0.07 * Math.cos(i),
        -0.42 - 0.638 * depth + 0.197 * wave,
      ],
      [
        1.01 * side + 0.025 * curl + 0.57 * sweep + 0.28 * wave,
        end * 0.903,
        -0.374 - 0.63 * depth + 0.102 * curl + wave,
      ],
      [
        1.09 * side - 0.089 * curl + 1.11 * sweep - 0.35 * wave,
        end - 0.127 * R(),
        -0.316 - 0.627 * depth + 0.134 * Math.cos(i * 4.77) + wave,
      ],
    ];
    f.lock(
      loose,
      line,
      [0.019, 0.094, width, 0.129, 0.114, 0.055, 0.0002],
      0.823,
      0.778 + 0.236 * R(),
      0.851,
    );
    if (!small || i % 2 === 0) {
      const offset: XYZ[] = line.map(([x, y, z], j) => [
        x + 0.039 * side + 0.043 * Math.sin(j + i),
        y + 0.053 * Math.cos(0.04 * i + j) - (0.047 * j) / 6,
        z - 0.077 * depth,
      ]);
      f.lock(loose, offset, [0.003, 0.045, 0.066, 0.059, 0.03, 0.002], 0.71, 0.812 + R() * 0.217, 0.708);
    }
    for (let j = 0; j < (small ? 1 : 3); j++) {
      const e = R() * 0.05;
      f.wisp(
        loose,
        line
          .slice(1)
          .map(([x, y, z], k) => [
            x + (k < 3 ? 0.109 : 0.048) * side + 0.033 * Math.sin(k * 1.06 + i * 0.9) + e,
            y - (0.111 * (k / 5) ** 3 * j) / 2,
            z - (0.116 + e) * depth + 0.029 * k,
          ]),
        0.004 + 0.004 * R(),
        j === 2 ? "=#4a3324" : "=#fff2d6",
      );
    }
  }
  // Behind each temple a broad arc sweeps through the occiput. Its
  // leading edge overlaps the loose hair, with the tips tucked under the cord.
  for (const sign of [-1, 1]) {
    const s = sign;
    for (let i = 0; i < 8; i++) {
      const v = i / 7;
      const path: XYZ[] = [
        [s * 0.865, 0.062 - 0.378 * v, -0.071],
        [s * (1.013 - 0.075 * v), 0.148 - 0.599 * v, -0.342],
        [s * (1.024 - 0.233 * v), 0.241 - 0.672 * v, -0.691],
        [s * (0.949 - 0.506 * v), 0.48 - 0.757 * v, -(0.846 + 0.127 * v)],
        [s * (0.767 - 0.578 * v), 0.741 - 0.662 * v, -(0.881 + 0.268 * v)],
        [s * (0.62 - 0.487 * v), 1.01 - 0.364 * v, -(0.69 + 0.44 * v)],
        [s * (0.436 - 0.288 * v) + 0.023, 1.161 - 0.106 * v, -(0.532 + 0.358 * v)],
        [(s * 0.25 + 0.093) * (1 - v * 0.62), 1.278, -0.438 - 0.192 * v],
      ];
      const depth = 0.822 + R() * 0.056,
        w = 0.107 + R() * 0.043;
      f.lock(
        head,
        path,
        [0.028, 0.116, w, 0.148, 0.135, 0.112, 0.076, 0.008],
        depth,
        0.826 + R() * 0.177,
        0.818,
      );
      if (!small || i % 2) {
        const ridge: XYZ[] = path.map(([x, y, z], k) => [
          x + 0.056 * s * Math.sin(4.41 * k + 0.56 * i),
          y + 0.058 * Math.cos(k * 1.77 + i),
          z - 0.055,
        ]);
        f.lock(
          head,
          ridge,
          [0.01, 0.04, 0.063, 0.068, 0.071, 0.04, 0.032, 0.006],
          0.704,
          0.84 + R() * 0.159,
          0.744,
        );
        for (let j = 0; j < 2; j++)
          f.wisp(
            head,
            ridge.map(([x, y, z], k) => [
              x + 0.024 * s * j,
              y + 0.025 * Math.sin(k * 1.87 + i) + j * 0.014,
              z - 0.052 + j * 0.019,
            ]),
            0.0056,
            j ? "=#704c34" : "=#ffefd4",
          );
      }
    }
    for (let i = 0; i < 5; i++) {
      const v = i / 4;
      const line: XYZ[] = [
        [s * 0.874, -0.152, -0.159 - 0.164 * v],
        [s * 0.987, -0.408, -0.296 - 0.208 * v],
        [s * 1.011, -0.677 - 0.086 * v, -0.295 - 0.347 * v],
        [s * (1.086 + 0.054 * v), -0.835 - 0.232 * v, -0.209 - 0.351 * v],
        [s * (1.29 + 0.067 * v), -0.911 - 0.328 * v, -0.148 - 0.325 * v],
        [s * (1.297 + 0.112 * v), -1.144 - 0.203 * v, -0.128 - 0.314 * v],
      ];
      f.lock(loose, line, [0.019, 0.091, 0.077, 0.052, 0.025, 0], 0.77, 0.942 + 0.088 * R(), 0.7);
      f.wisp(
        loose,
        line.map(([x, y, z], j) => [x + 0.07 * s, y - 0.033 * Math.sin(j) + 0.012, z - 0.029]),
        0.0058,
      );
    }
  }
  return falls;
}
