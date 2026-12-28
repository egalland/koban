import * as T from "three";
import { group, turn, geometry, type XYZ, type Ink } from "./form";
import { hands } from "./hand";
import { lamellar, lacque, brocade, crepe, throat } from "./pigments";
import { smith, gild, kiku, outline, oldGold, lightGold, deepGold } from "./engraving";
import { silk } from "./odoshi";
import { radius } from "./brush";

const { strand, ball, profile, mesh } = smith;
const ink = "=#141117",
  lacquered = "=#211e22",
  coal = "=#110e11";
const linen = "*#fbd99d";
type Surface = (u: number, v: number) => XYZ;

function skin(p: T.Object3D, material: T.Material, at: Surface, m = 29, n = 9) {
  const pts: number[] = [],
    tri: number[] = [],
    uv: number[] = [];
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= m; i++) {
      const k = j * (m + 1) + i;
      pts.push(...at(i / m, j / n));
      uv.push(i / m, 1 - j / n);
      if (i && j) tri.push(k - m - 2, k - 1, k - m - 1, k - 1, k, k - m - 1);
    }
  }
  mesh(p, geometry(pts, tri, undefined, uv), material);
}
const tip = (a: XYZ, dz: number, dy = 0, dx = 0): XYZ => [a[0] + dx, a[1] + dy, a[2] + dz];
const run = (fn: (t: number) => XYZ, n = 12) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
function edge(p: T.Object3D, path: XYZ[], r: number, color: Ink = oldGold) {
  strand(p, ink, path, r * 1.72, 0.87, path.length * 2, 7);
  strand(
    p,
    color,
    path.map((pt) => tip(pt, r * 0.77, r * 0.18)),
    r * 1.07,
    1,
    path.length * 2,
    7,
  );
  if (!p.userData.compact && r > 0.015)
    strand(
      p,
      lightGold,
      path.map((pt) => tip(pt, r * 1.75, r * 0.46)),
      [0.002, r * 0.227, r * 0.151, 0.001],
      1,
      path.length,
      4,
    );
}
function pin(p: T.Object3D, at: XYZ, r: number, d = 0.78) {
  const [x, y, z] = at;
  ball(p, outline, x, y - 0.003, z, r * 1.34, r * d * 1.39, r * 0.392, 9);
  ball(p, oldGold, x, y, z + r * 0.236, r, r * d, r * 0.642, 10);
  ball(p, lightGold, x - r * 0.097, y + r * 0.11, z + r * 0.578, r * 0.53, r * d * 0.536, r * 0.333, 8);
}
// The gilded wave on the crown of the pauldron is chased into the curve.
function waves(p: T.Object3D, at: Surface) {
  const roll = (path: [number, number][], widths: number[]) => {
    const ctrl = path.map(([u, v]) => at(u, v));
    strand(
      p,
      outline,
      ctrl.map((a) => tip(a, 0.011, -0.005)),
      widths.map((r) => r * 1.27),
      0.681,
      21,
      7,
    );
    strand(
      p,
      oldGold,
      ctrl.map((a) => tip(a, 0.024)),
      widths,
      0.72,
      24,
      8,
    );
    strand(
      p,
      lightGold,
      ctrl.map((a) => tip(a, 0.039, 0.004)),
      widths.map((r) => r * 0.415),
      0.711,
      22,
      6,
    );
  };
  roll(
    [
      [0.01, 0.79],
      [0.122, 0.776],
      [0.28, 0.431],
      [0.368, 0.334],
      [0.483, 0.53],
      [0.524, 0.664],
      [0.632, 0.719],
      [0.737, 0.64],
      [0.765, 0.722],
      [0.722, 0.831],
    ],
    [0, 0.013, 0.028, 0.043, 0.039, 0.023, 0.012, 0.008, 0.003],
  );
  roll(
    [
      [0.168, 0.713],
      [0.222, 0.414],
      [0.343, 0.281],
      [0.378, 0.441],
      [0.319, 0.572],
      [0.27, 0.553],
      [0.291, 0.481],
    ],
    [0, 0.018, 0.033, 0.026, 0.018, 0.011, 0.003],
  );
  roll(
    [
      [0.273, 0.92],
      [0.302, 0.78],
      [0.391, 0.557],
      [0.446, 0.611],
      [0.531, 0.827],
      [0.629, 0.808],
    ],
    [0.003, 0.026, 0.029, 0.017, 0.007, 0.002],
  );
  roll(
    [
      [0.472, 0.494],
      [0.511, 0.536],
      [0.535, 0.32],
      [0.604, 0.277],
      [0.675, 0.539],
      [0.615, 0.525],
      [0.613, 0.426],
    ],
    [0.002, 0.015, 0.022, 0.026, 0.018, 0.011, 0.001],
  );
  roll(
    [
      [0.666, 0.818],
      [0.762, 0.759],
      [0.805, 0.512],
      [0.871, 0.666],
      [0.931, 0.835],
      [1, 0.84],
    ],
    [0.001, 0.022, 0.023, 0.019, 0.011, 0.002],
  );
  roll(
    [
      [0.067, 0.902],
      [0.068, 0.692],
      [0.117, 0.642],
      [0.156, 0.699],
      [0.121, 0.805],
      [0.087, 0.741],
    ],
    [0.002, 0.017, 0.025, 0.014, 0.007, 0.001],
  );
}

export function armor(p: T.Object3D) {
  const cloth = crepe(),
    crimson = brocade(),
    plates = lamellar(),
    black = lacque(),
    neck = throat();
  const { cord, bow } = silk();
  const bust = group(p);
  const shoulders: T.Group[] = [];
  const small = !!p.userData.compact;
  const lineCount = small ? 47 : 95;

  // Back of the haramaki, sternum, and neck. The near shoulder sits higher
  // than the one the raised arm hides, giving the chest a three-quarter turn.
  profile(bust, ink, [
    [-3.29, 1.58, 0.68, -0.188],
    [-2.51, 1.69, 0.591, -0.151],
    [-1.81, 1.621, 0.568, -0.128],
    [-1.283, 1.243, 0.469, -0.115],
    [-0.916, 0.689, 0.35, -0.087],
    [-0.842, 0.424, 0.273, -0.05],
  ]);
  const throatLine: Surface = (u, v) => {
    const a = (u - 0.5) * Math.PI * 1.38;
    return [
      0.121 + (0.583 + 0.081 * v) * Math.sin(a),
      -0.346 - v * 1.347 + 0.088 * (u - 0.5),
      -0.144 + (0.657 + 0.061 * v) * Math.cos(a),
    ];
  };
  skin(bust, neck, throatLine, 29, 14);
  const highCollar: Surface = (u, v) => [
    -1.02 + u * 2.03,
    -0.862 + 0.231 * Math.sin(u * 3.4) + 0.176 * u - 0.733 * v,
    -0.495 + 0.132 * Math.cos(u * 6.28) + 0.293 * v,
  ];
  skin(bust, crimson, highCollar, 22, 6);
  strand(
    bust,
    outline,
    run((t) => highCollar(t, 0)),
    0.023,
    1,
    21,
  );
  for (const s of [-1, 1]) {
    const near = s > 0;
    const drape: Surface = (u, v) => {
      const a = (u - 0.46) * 2.34;
      const r = 0.816 + 0.078 * v + 0.047 * Math.sin(30 * u + v * 2.7) + 0.031 * Math.sin(18 * u - v * 2.37);
      const x = 1.242 + v * 0.462 + r * Math.sin(a);
      return [
        s * x,
        (near ? -1.061 : -1.319) - v * 2.44 - 1.76 * (u - 0.479) ** 2 + 0.025 * Math.cos(a),
        -0.213 + r * Math.cos(a) - 0.143 * v + (near ? 0.04 : -0.197) - 0.227 * Math.max(0, 1 - 5 * v),
      ];
    };
    skin(bust, cloth, drape, small ? 31 : 51, 13);
    // Inner lining and red brocade, folded from the nape toward the chest.
    const lapel: Surface = (u, v) => {
      const x =
        0.877 +
        0.169 * Math.sin(Math.PI * (u + 0.067)) -
        1.584 * Math.pow(u, 1.343) +
        v * (0.201 + 0.178 * u);
      const y =
        -0.615 - 0.31 * u - 1.41 * Math.pow(u, 1.57) + 0.037 * Math.sin(6 * u) - v * (0.156 + 0.075 * u);
      const z =
        -0.092 +
        0.971 * Math.sin(Math.min(1, u * 1.27) * 1.571) +
        0.047 * Math.sin(Math.PI * v) +
        0.016 * Math.sin(10 * u + v * 4) -
        v * 0.02 -
        0.774 * Math.pow(u, 4.52);
      return [s * x + (near ? 0 : -0.173), y + (near ? 0 : -0.189), z - (near ? 0 : 0.179)];
    };
    const inside: Surface = (u, v) => {
      const a = lapel(u, 0);
      return [a[0] + s * (-0.192 + v * 0.215), a[1] + 0.096 * (1 - v), a[2] - 0.21 * (1 - v)];
    };
    skin(bust, black, inside);
    strand(
      bust,
      outline,
      run((t) => tip(lapel(t, 0), -0.037, 0.03, -0.084 * s)),
      0.049,
      1,
      18,
    );
    skin(bust, crimson, lapel, 36, 10);
    const inner = run((t) => tip(lapel(t, 0), 0.007, 0.014, -s * 0.039), 21);
    strand(bust, ink, inner, 0.065, 0.79, 30);
    strand(
      bust,
      linen,
      inner.map((pt) => tip(pt, 0.026)),
      0.042,
      0.91,
      31,
    );
    strand(
      bust,
      "=#fff3c9",
      inner.map((pt) => tip(pt, 0.062, 0.007, -0.009 * s)),
      [0.001, 0.011, 0.006, 0.003, 0.001],
      1,
      21,
      5,
    );
    strand(
      bust,
      "=#601b12",
      run((t) => tip(lapel(t, 0.976), 0.01), 19),
      0.021,
      0.76,
      24,
    );
    const band: Surface = (u, v) => {
      const a = lapel(u, 0.985);
      return [
        a[0] + s * v * 0.321,
        a[1] - v * 0.201,
        a[2] + 0.057 * Math.sin(v * Math.PI) + v * 0.049 - 0.176 * v * u,
      ];
    };
    skin(bust, black, band);
    edge(
      bust,
      run((t) => tip(band(t, 0.8), 0.008)),
      0.013,
    );
    strand(
      bust,
      ink,
      run((t) => tip(band(t, 0.055), 0.01)),
      0.018,
      1,
      16,
    );
    // Backing fills the shadow beneath the overlapping plates.
    const shoulder = group(bust, near ? 0.986 : -1.059, near ? -0.677 : -1.034, near ? 0.13 : -0.24);
    shoulders.push(shoulder);
    shoulder.rotation.z = near ? 0.048 : -0.037;
    shoulder.scale.setScalar(near ? 1 : 0.891);
    ball(shoulder, coal, s * 0.803, -1.136, -0.458, 0.784, 1.032, 0.644, 21);
    for (let row = 4; row >= 0; row--) {
      const top = row === 0;
      const plate: Surface = (u, v) => {
        const level = (top ? 0 : row - 0.086) + v;
        const bend = Math.sin(Math.PI * u);
        const w = 1.214 + level * 0.045;
        const x = -0.009 + 0.103 * level + w * u + 0.016 * Math.sin(1.48 * level);
        const rise = 0.133 * bend + 0.062 * u - 0.021 * Math.pow(u, 3);
        const y =
          -0.273 -
          0.347 * level +
          rise +
          0.028 * Math.sin(u * 3.4 + level * 0.39) +
          (top ? 0.031 * bend * (1 - v) : 0);
        const z =
          0.382 +
          0.314 * bend +
          0.237 * (1 - u) +
          0.035 * v -
          0.016 * level +
          (top ? 0.067 : 0) +
          (top ? 0.066 * Math.sin(v * 3.14) : 0.006 * Math.sin(u * turn * 16 + 0.422));
        return [s * x, y, z];
      };
      const rear: Surface = (u, v) => tip(plate(u, v), -0.116, -0.024, s * 0.011);
      skin(shoulder, black, rear, 20, 2);
      skin(shoulder, top ? black : plates, plate, top ? 32 : lineCount, top ? 9 : 4);
      for (const side of [0, 1]) {
        const rim = run((t) => plate(side, t), 7);
        if (side === 0) edge(shoulder, rim, top ? 0.022 : 0.014);
        else strand(shoulder, ink, rim, 0.016, 1, 8, 7);
      }
      if (top) {
        const back: Surface = (u, v) => {
          const a = plate(u, 0);
          return [
            a[0] + s * v * 0.051,
            a[1] + 0.121 * Math.sin(v * Math.PI * 0.85) * Math.sin(u * Math.PI) - 0.068 * v,
            a[2] - 0.79 * v,
          ];
        };
        skin(shoulder, black, back, 28, 8);
        strand(
          shoulder,
          coal,
          run((u) => tip(back(u, 0.47), -0.004), 20),
          0.021,
          0.9,
          27,
        );
        edge(
          shoulder,
          run((u) => tip(plate(u, 0), 0.009), 18),
          0.022,
          lightGold,
        );
        waves(shoulder, plate);
      }
      edge(
        shoulder,
        run((u) => tip(plate(u, 1), 0.012), 21),
        top ? 0.023 : 0.0154,
        lightGold,
      );
      if (!top) {
        const slots = 8;
        for (let j = 0; j < slots; j++) {
          const u = (j + 0.52) / slots;
          const a = tip(plate(u, 0.242), 0.005);
          const [x, y, z] = a;
          const tab = smith.box(shoulder, deepGold, x, y, z, 0.049, 0.058, 0.027);
          tab.rotation.z = 0.415 * s;
          pin(shoulder, tip(a, 0.017), 0.0295, 0.79);
        }
        for (let j = 0; j < 6; j++) {
          const u = 0.042 + j * 0.184;
          pin(shoulder, tip(plate(u, 0.904), 0.011), 0.033, 0.891);
        }
      }
    }
  }
  // The front cuirass wraps around the ribs. Two buckles hold the braided guard.
  const bridge: Surface = (u, v) => {
    const t = Math.PI * (u - 0.5) * 0.732;
    const y = -1.829 + 0.327 * u + 0.055 * Math.sin(u * 3.61) - v * 0.311;
    return [-0.126 + 0.986 * Math.sin(t) - 0.024 * v, y, 0.412 + 0.58 * Math.cos(t) + 0.037 * v];
  };
  for (let i = 4; i >= 0; i--) {
    const piece: Surface = (u, v) =>
      tip(bridge(u, v + i), -0.051 * i + 0.022 * Math.sin(v * Math.PI), 0, -0.013 * i);
    skin(bust, i === 0 ? black : plates, piece, i ? lineCount : 32, 6);
    edge(
      bust,
      run((t) => tip(piece(t, 0.979), 0.01), 18),
      0.0141,
    );
    if (i === 0) {
      edge(
        bust,
        run((t) => piece(t, 0.01), 18),
        0.024,
        lightGold,
      );
      const thread = run((t) => tip(piece(t, 0.824), 0.048), 14);
      cord(bust, thread, 0.045, 1);
    }
    for (let j = 0; j < 14; j++) {
      const u = (j + 0.5) / 14;
      pin(bust, tip(piece(u, i === 0 ? 0.332 : 0.179), 0.011), i === 0 && j % 3 === 0 ? 0.035 : 0.018);
    }
  }
  for (const u of [0.139, 0.84]) {
    const [x, y, z] = bridge(u, 0.342);
    const lock = group(bust, x, y, z + 0.053);
    lock.rotation.z = -0.233;
    lock.rotation.y = (u - 0.5) * 1.56;
    smith.box(lock, outline, 0, 0, 0, 0.196, 0.221, 0.067);
    smith.box(lock, oldGold, 0, 0, 0.034, 0.168, 0.201, 0.04);
    smith.box(lock, ink, 0, 0, 0.064, 0.114, 0.145, 0.028);
    kiku(lock, 0, 0, 0.079, 0.065, 8);
    edge(
      lock,
      [
        [0, -0.102, 0.046],
        [0.013, -0.156, 0.062],
        [0, -0.254, 0.088],
      ],
      0.018,
    );
    pin(lock, [0, -0.243, 0.083], 0.029);
  }
  const tassels = [...bow(bust, -1), ...bow(bust, 1)];
  const arm = group(p, -2.047, -1.47, 1.02);
  const fist = group(p, 0.742, -3.62, 1.673);
  const joints = hands(arm, fist);
  const otherSleeve: Surface = (u, v) => {
    const a = (u - 0.5) * turn;
    const r = 0.376 + 0.257 * v + 0.043 * Math.sin(7 * a + v * 1.6) + 0.018 * Math.cos(16 * a - 3 * v);
    return [
      -0.161 - 0.37 * v + r * Math.sin(a),
      -0.582 - 2.02 * v + 0.136 * Math.sin(a) + 0.052 * Math.cos(a * 2),
      -0.083 + 0.966 * r * Math.cos(a),
    ];
  };
  skin(fist, crimson, otherSleeve, small ? 36 : 55, 17);
  for (const [v, r, c] of [
    [-0.028, 0.047, ink],
    [-0.016, 0.031, linen],
    [0.012, 0.025, outline],
    [0.088, 0.015, ink],
  ] as const) {
    strand(
      fist,
      c,
      run((u) => otherSleeve(u, v), 41),
      r,
      1,
      55,
      7,
    );
  }
  ball(fist, outline, -0.18, -0.614, -0.104, 0.346, 0.12, 0.246, 22);
  // Kimono sleeve opens in a V around the wrist. The near fold overlaps the lining.
  ball(arm, "=#271816", -0.111, -0.291, -0.08, 0.411, 0.528, 0.266, 22).rotation.z = -0.307;
  ball(arm, "=#351814", -0.276, -0.561, -0.094, 0.417, 0.607, 0.185, 26).rotation.z = -0.289;
  for (const s of [-1, 1]) {
    const inner = (u: number): XYZ => [
      s > 0
        ? radius([0.264, 0.218, 0.088, -0.13, -0.39, -0.67, -0.861], u)
        : radius([-0.243, -0.363, -0.48, -0.53, -0.559, -0.57, -0.711], u),
      0.15 - 1.398 * u - (s > 0 ? 0 : 0.009),
      radius(
        s > 0
          ? [-0.092, 0.21, 0.317, 0.396, 0.443, 0.464, 0.486]
          : [-0.011, 0.168, 0.251, 0.28, 0.311, 0.326, 0.34],
        u,
      ),
    ];
    const sleeve: Surface = (u, v) => {
      const [x, y, z] = inner(u);
      const full = 0.175 + 0.188 * u;
      return [x + s * full * v, y - v * (0.227 - 0.062 * u), z + 0.061 * Math.sin(3.47 * v) + 0.031 * v];
    };
    skin(arm, crimson, sleeve, 26, 10);
    const seam = run((t) => tip(sleeve(t, 0), 0.014, 0.006, -s * 0.014), 16);
    strand(arm, ink, seam, 0.056, 0.862, 26);
    strand(
      arm,
      linen,
      seam.map((a) => tip(a, 0.027)),
      0.039,
      0.924,
      29,
    );
    strand(
      arm,
      "=#fff3d4",
      seam.map((a) => tip(a, 0.062, 0, -s * 0.016)),
      [0, 0.01, 0.004, 0.002],
      1,
      16,
      5,
    );
    const fold: Surface = (u, v) => {
      const [x, y, z] = inner(u);
      return [
        x + s * v * (s > 0 ? 0.458 : 0.842) + s * 0.117 + s * 0.174 * Math.sin(3.57 * u) * v,
        y - 0.108 - v * (0.81 - 0.35 * u) - 0.062 * Math.sin(v * 3.14),
        z - 0.056 - 0.267 * v + 0.063 * Math.sin(13.13 * v + 3.45 * u),
      ];
    };
    skin(arm, crimson, fold, 24, 16);
    strand(
      arm,
      "=#601710",
      run((t) => sleeve(t, 0.971), 14),
      0.026,
      0.61,
      18,
    );
    strand(
      arm,
      "=#661b12",
      run((t) => fold(t, 0.62), 12),
      [0, 0.021, 0.014, 0],
      0.54,
      16,
    );
  }
  gild(bust);
  gild(arm);
  return { arm, ...joints, tassels, fist, shoulders };
}
