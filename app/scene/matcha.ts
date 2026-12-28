import * as T from "three";
import { group, geometry, clamp, turn } from "./form";
import { series } from "./brush";
import { breakers, sketch, textile } from "./brocade";
import { shop, ink, gold, brass, blue, type Cue } from "./regalia";
const { disk, hoop, mesh, strand, ball } = shop;

// A thrown chawan. The wave follows its curved wall, and raised gold
// seams sit just above the glaze at the lip and along the firing cracks.
function porcelain() {
  return textile(1024, 352, (g) => {
    const col = g.createLinearGradient(0, 0, 0, 352);
    col.addColorStop(0, "#93cec2");
    col.addColorStop(0.21, "#2c797e");
    col.addColorStop(0.63, "#073a5b");
    col.addColorStop(1, "#11294a");
    g.fillStyle = col;
    g.fillRect(0, 0, 1024, 352);
    const r = series(891);
    for (let i = 0; i < 196; i++) {
      g.fillStyle = i % 3 ? "#faffd214" : "#1c313d24";
      g.fillRect(r() * 1024, r() * 352, 8 + r() * 112, 2 + r() * 3);
    }
    for (const x of [0, 343, 686]) {
      g.fillStyle = "#ce3821";
      g.beginPath();
      g.arc(x + 221, 144, 72, 0, turn);
      g.fill();
      breakers(g, x + 32, 66, 0.71);
    }
    for (let i = 0; i < 23; i++) {
      const x = i * 47;
      sketch(g, `M${x} 351 l-24 -25 24 -25 24 25Z`, "#162b40", "#f8b851", 4);
    }
    g.fillStyle = "#d18d3f";
    g.fillRect(0, 286, 1024, 5);
    for (let i = 0; i < 1000; i++) {
      g.fillStyle = i % 3 ? "#fff1c4a0" : "#f4a34d99";
      g.fillRect(r() * 1024, r() * 350, 1 + r() * 3, 1 + r() * 3);
    }
  });
}
function steam(parent: T.Object3D) {
  const N = 17;
  const pos: number[] = [],
    tri: number[] = [],
    cols: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j <= N; j++) {
      const u = j / N;
      for (const s of [-1, 1]) {
        pos.push(0.022 * s, u * 0.643, i * 0.028);
        cols.push(1, 0.943, 0.806, Math.sin(Math.PI * u) ** 0.91 * 0.49);
      }
      const a = pos.length / 3;
      if (j) tri.push(a - 4, a - 3, a - 2, a - 2, a - 3, a - 1);
    }
  const geo = geometry(pos, tri);
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 4));
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    side: T.DoubleSide,
    vertexColors: true,
    depthWrite: false,
  });
  const wisps = mesh(parent, geo, mat);
  wisps.frustumCulled = false;
  wisps.userData.live = true;
  const p = geo.getAttribute("position") as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  return (age: number, sip: number) => {
    mat.opacity = (1 - 0.83 * sip) * clamp((age - 1.96) * 2.8);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= N; j++) {
        const u = j / N,
          a = age * 4.69 - i * 2.087 - u * 8.288,
          k = 2 * (i * (N + 1) + j);
        const x = (i - 1) * 0.142 + (0.021 + 0.047 * u) * Math.cos(a) - 0.102 * u * u;
        const y = u * (0.641 + 0.102 * Math.cos(3.13 * age + i)) + 0.021 * Math.sin(a);
        const z = 0.072 * Math.cos(i + a * 0.91);
        const r =
          0.004 + (0.016 + 0.024 * u) * Math.sin(u * Math.PI) ** 0.72 * (1 + 0.28 * Math.sin(a * 0.5));
        p.setXYZ(k, x - r, y, z);
        p.setXYZ(k + 1, x + r, y, z);
      }
    }
    p.needsUpdate = true;
  };
}
export function tea(root: T.Group) {
  const cup = group(root, 0.118, 0.015, -0.144);
  const rows = [
    [-0.249, 0.153],
    [-0.231, 0.219],
    [-0.184, 0.289],
    [-0.113, 0.342],
    [-0.043, 0.356],
    [0.033, 0.371],
    [0.113, 0.371],
    [0.17, 0.384],
    [0.209, 0.394],
    [0.227, 0.39],
  ];
  const sides = root.userData.compact ? 38 : 62;
  const pos: number[] = [],
    ids: number[] = [],
    uv: number[] = [];
  for (const [j, [y, r]] of rows.entries()) {
    for (let i = 0; i <= sides; i++) {
      const u = i / sides,
        a = turn * (u - 0.5);
      const shell = r + 0.004 * Math.cos(14 * a + 0.9 * y) + 0.003 * Math.sin(5.2 * y + 4 * a);
      pos.push(shell * Math.sin(a), y + 0.004 * Math.sin(5 * a), shell * Math.cos(a));
      uv.push(u, (y + 0.25) / 0.477);
      if (i && j) {
        const k = j * (sides + 1) + i,
          n = sides + 1;
        ids.push(k - n - 1, k - n, k - 1, k - n, k, k - 1);
      }
    }
  }
  mesh(
    cup,
    geometry(pos, ids, undefined, uv),
    new T.MeshPhongMaterial({
      map: porcelain(),
      specular: 0x728a76,
      shininess: 71,
    }),
  );
  shop.profile(
    cup,
    "~#c1e1c8",
    [
      [0.232, 0.381, 0.381],
      [0.222, 0.355, 0.355],
      [0.148, 0.35, 0.35],
      [0.07, 0.331, 0.331],
      [-0.013, 0.32, 0.32],
      [-0.148, 0.251, 0.251],
      [-0.19, 0.01, 0.01],
    ],
    sides,
  );
  disk(cup, ink, 0, -0.256, 0, 0.172, 0.181, 0.065, 32);
  disk(cup, blue, 0, -0.286, 0, 0.184, 0.174, 0.022, 32);
  disk(cup, brass, 0, -0.303, 0, 0.153, 0.151, 0.02, 32);
  for (const [y, r, d, c] of [
    [0.224, 0.379, 0.02, gold],
    [0.181, 0.387, 0.008, ink],
    [0.158, 0.384, 0.007, gold],
    [-0.185, 0.286, 0.011, gold],
    [-0.24, 0.182, 0.014, brass],
    [-0.283, 0.182, 0.008, gold],
  ] as const)
    hoop(cup, c, 0, y, 0, r, d, 48).rotation.x = Math.PI / 2;
  for (const [a, points] of [
    [
      -0.695,
      [
        [0.237, 0],
        [0.159, 0.062],
        [0.074, -0.039],
        [0.021, 0.053],
        [-0.094, 0.041],
        [-0.182, 0.154],
      ],
    ],
    [
      -0.695,
      [
        [0.074, -0.039],
        [0.044, -0.223],
        [-0.039, -0.327],
      ],
    ],
    [
      0.972,
      [
        [0.228, 0],
        [0.15, -0.106],
        [0.059, -0.035],
        [-0.002, -0.13],
        [-0.033, -0.31],
        [-0.12, -0.29],
      ],
    ],
    [
      0.972,
      [
        [0.059, -0.035],
        [0.015, 0.082],
        [-0.158, 0.189],
        [-0.18, 0.299],
      ],
    ],
  ] as const) {
    strand(
      cup,
      gold,
      points.map(([y, shift]) => {
        const j = rows.findIndex(([level]) => level >= y);
        const [y1, r1] = rows[j < 1 ? rows.length - 1 : j],
          [y0, r0] = rows[j < 1 ? rows.length - 2 : j - 1];
        const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + 0.006;
        return [r * Math.sin(a + shift), y, r * Math.cos(a + shift)];
      }),
      0.009,
      0.72,
      13,
      5,
    );
  }
  const brew = group(cup, 0, 0.084, 0);
  disk(brew, "~#879a33", 0, 0, 0, 0.346, 0.34, 0.024, 42);
  hoop(brew, "=#daeb8b", 0, 0.013, 0, 0.319, 0.007, 38).rotation.x = Math.PI / 2;
  const r = series(190);
  for (let i = 0; i < 24; i++) {
    const a = turn * r(),
      d = 0.23 + 0.072 * r(),
      s = 0.006 + 0.009 * r();
    ball(brew, "=#c0d35b", d * Math.sin(a), 0.014, d * Math.cos(a), s, 0.004, s, 6);
  }
  const fumes = group(cup, 0, 0.219, 0.013);
  const rise = steam(fumes);
  return (age: number, s: Cue) => {
    const sip = s.play,
      nod = Math.sin(9.27 * s.elapsed);
    cup.rotation.x = 0.279 - 0.934 * sip + 0.052 * sip * nod;
    cup.rotation.z = -0.064 - 0.179 * sip;
    cup.rotation.y = -0.058 + 0.091 * Math.sin(age * 3.48);
    brew.rotation.x = -0.056 + 0.33 * sip + 0.017 * Math.sin(9.14 * age);
    brew.rotation.z = 0.038 + 0.07 * sip;
    brew.position.y = 0.168 - 0.083 * sip - 0.017 * clamp((age - 3.19) * 2);
    brew.scale.z = 1 - 0.038 * sip;
    fumes.quaternion.copy(cup.quaternion).invert();
    rise(age, sip);
  };
}
