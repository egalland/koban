import * as T from "three";
import { group, geometry, clamp, turn } from "./form";
import { series } from "./brush";
import { breakers, glaze, sketch, textile } from "./brocade";
import { shop, ink, gold, brass, blue, type Cue } from "./regalia";
const { disk, hoop, mesh, strand } = shop;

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
    // Thin celadon pooling below the lip, in the throwing grooves.
    for (let j = 0; j < 5; j++) {
      g.beginPath();
      for (let x = 0; x <= 1024; x += 8) {
        const a = (turn * x) / 1024;
        g.lineTo(x, 19 + 9 * j + 2.4 * Math.cos(8 * a) + (2 + j) * Math.sin(21 * a + j * 0.36));
      }
      g.strokeStyle = j % 2 ? "#10374d59" : "#c2f5cc8a";
      g.lineWidth = j % 2 ? 3 : 4;
      g.stroke();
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
      for (const s of [-1, 0, 1]) {
        pos.push(0.022 * s, u * 0.643, i * 0.028);
        cols.push(1, 0.943, 0.806, s ? 0 : Math.sin(Math.PI * u) ** 0.91 * 0.62);
        const k = pos.length / 3 - 1;
        if (j && s > -1) tri.push(k - 4, k - 3, k - 1, k - 1, k - 3, k);
      }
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
          k = 3 * (i * (N + 1) + j);
        const x = (i - 1) * 0.142 + (0.021 + 0.047 * u) * Math.cos(a) - 0.102 * u * u;
        const y = u * (0.641 + 0.102 * Math.cos(3.13 * age + i)) + 0.021 * Math.sin(a);
        const z = 0.072 * Math.cos(i + a * 0.91);
        const r =
          0.004 + (0.016 + 0.024 * u) * Math.sin(u * Math.PI) ** 0.72 * (1 + 0.28 * Math.sin(a * 0.5));
        p.setXYZ(k, x - 1.65 * r, y, z);
        p.setXYZ(k + 1, x, y, z);
        p.setXYZ(k + 2, x + 1.65 * r, y, z);
      }
    }
    p.needsUpdate = true;
  };
}
const inside: [number, number][] = [
  [0.232, 0.381],
  [0.222, 0.355],
  [0.148, 0.35],
  [0.07, 0.331],
  [-0.013, 0.32],
  [-0.148, 0.251],
  [-0.19, 0.01],
];

function froth() {
  return textile(256, 256, (c) => {
    const wash = c.createRadialGradient(114, 107, 9, 128, 128, 128);
    wash.addColorStop(0, "#496417");
    wash.addColorStop(0.52, "#769524");
    wash.addColorStop(0.82, "#9daf3c");
    wash.addColorStop(0.92, "#d1dd72");
    wash.addColorStop(1, "#485313");
    c.fillStyle = wash;
    c.fillRect(0, 0, 256, 256);
    const r = series(190);
    for (let i = 0; i < 570; i++) {
      const a = turn * r();
      const d = 117 - r() ** 2 * (24 + 13 * Math.sin(5 * a) + 8 * Math.cos(9 * a));
      const x = 128 + d * Math.sin(a),
        y = 128 + d * Math.cos(a);
      const size = 0.65 + 3.3 * r() ** 3;
      c.fillStyle = "#37471297";
      c.beginPath();
      c.arc(x, y, size, 0, turn);
      c.fill();
      c.fillStyle = "#f3f5b0d1";
      c.beginPath();
      c.arc(x - 0.25 * size, y - 0.38 * size, 0.68 * size, 0, turn);
      c.fill();
    }
  });
}

// Intersect the tilting surface with each segment of the inner profile.
// Thus the meniscus stays against the bowl even when Genzō takes a sip.
function drink(cup: T.Group, sides: number) {
  const radii = [0.28, 0.54, 0.76, 0.9, 0.976, 1];
  const pts = [0, 0, 0],
    uv = [0.5, 0.5],
    tri: number[] = [];
  const rays = Array.from({ length: sides }, (_, i) => {
    const a = (turn * i) / sides;
    return { x: Math.sin(a), z: Math.cos(a) };
  });
  for (const [j, r] of radii.entries())
    for (const [i, { x, z }] of rays.entries()) {
      const k = pts.length / 3,
        l = i === sides - 1 ? k + 1 - sides : k + 1;
      pts.push(x * r * 0.34, 0, z * r * 0.34);
      uv.push(0.5 + 0.5 * x * r, 0.5 + 0.5 * z * r);
      if (j) tri.push(k - sides, k, l, l, l - sides, k - sides);
      else tri.push(0, k, l);
    }
  const geo = geometry(pts, tri, undefined, uv);
  const brew = mesh(cup, geo, glaze({ map: froth(), shininess: 67, specular: 0x54503b }));
  brew.userData.live = true;
  const vertices = geo.getAttribute("position") as T.BufferAttribute;
  vertices.setUsage(T.DynamicDrawUsage);
  return (age: number, sip: number) => {
    const level = 0.159 - 0.079 * sip - 0.024 * clamp((age - 7.19) * 2);
    const pitch = 0.073 - 0.427 * sip - 0.013 * Math.sin(9.14 * age),
      roll = 0.038 + 0.07 * sip;
    vertices.setXYZ(0, 0, level, 0);
    for (let i = 0; i < sides; i++) {
      const { x, z } = rays[i];
      const slope = x * roll + z * pitch;
      let radius = 0.35;
      for (let j = 1; j < inside.length; j++) {
        const [y0, r0] = inside[j - 1],
          [y1, r1] = inside[j];
        if (level + slope * r1 + 0.006 < y1) continue;
        const k = (r1 - r0) / (y1 - y0);
        radius = (r0 + k * (level + 0.006 - y0)) / (1 - k * slope);
        break;
      }
      const ripple = (0.002 + 0.004 * sip) * Math.sin(6.7 * age + 2.6 * x + z * 2);
      for (let j = 0; j < radii.length; j++) {
        const u = radii[j],
          r = radius * u;
        const rise = j === radii.length - 1 ? 0.006 : ripple * 4 * u * (1 - u);
        vertices.setXYZ(1 + j * sides + i, x * r, level + r * slope + rise, z * r);
      }
    }
    vertices.needsUpdate = true;
    geo.computeVertexNormals();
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
    glaze({
      map: porcelain(),
      specular: 0x5d706c,
      shininess: 56,
    }),
  );
  shop.profile(
    cup,
    "~#c1e1c8",
    inside.map(([y, r]) => [y, r, r]),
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
  const brew = drink(cup, sides);
  const fumes = group(cup, 0, 0.219, 0.013);
  const rise = steam(fumes);
  return (age: number, s: Cue) => {
    const sip = s.play;
    brew(age, sip);
    fumes.quaternion.copy(root.parent!.quaternion).invert();
    rise(age, sip);
  };
}
