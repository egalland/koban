import * as T from "three";
import { group, turn, geometry, type XYZ } from "./form";
import { smith, oldGold, lightGold, outline, kiku } from "./engraving";
import { fabric, seam, midnight, red, orange, ivory, ore, bolt, type Fabrics } from "./tailor";
import { cord, type Cue } from "./regalia";
import { ease } from "../../lib/acting";
import type { Prop } from "../../lib/interlude";

const { mesh, strand, ball, hoop, disk } = smith;
const ash = "~#30202c",
  crimson = "~#891b1b",
  vermilion = "~#ce361c";

function moon(p: T.Group) {
  const blade = new T.Shape();
  blade.moveTo(-1.18, 0.622);
  blade.bezierCurveTo(-0.842, -0.889, 0.842, -0.889, 1.18, 0.622);
  blade.bezierCurveTo(0.83, -0.428, -0.83, -0.428, -1.18, 0.622);
  const relief = new T.ExtrudeGeometry(blade, {
    depth: 0.059,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSegments: 2,
    bevelSize: 0.014,
    curveSegments: 26,
  });
  mesh(p, relief, lightGold, 0, 1.329, 1.01);
  const edge = (u: number): XYZ => {
    const a = 1 - u;
    return [
      -1.18 * a ** 3 - 3 * 0.842 * a * a * u + 3 * 0.842 * a * u * u + 1.18 * u ** 3,
      1.329 + 0.622 * (a ** 3 + u ** 3) - 0.889 * 3 * a * u,
      1.042,
    ];
  };
  seam(p, outline, edge, 0.035, 43);
  seam(
    p,
    ore,
    (u) => {
      const [x, y, z] = edge(u);
      return [x, y + 0.025, z + 0.041];
    },
    0.018,
    43,
  );
  for (const [z, r, c] of [
    [1.14, 0.242, midnight],
    [1.176, 0.214, oldGold],
    [1.19, 0.175, red],
  ] as const)
    disk(p, c, 0, 0.865, z, r, r, 0.062, 24).rotation.x = Math.PI / 2;
  kiku(p, 0, 0.865, 1.231, 0.137, 10);
}
// Fluted steel bowl, overlapping neck lames and turned-back fukigaeshi.
export function kabuto(p: T.Group, kit: Fabrics) {
  const at = (u: number, v: number, add = 0): XYZ => {
    const a = turn * (u - 0.5),
      t = v * 1.478;
    const r = (1.212 + 0.021 * Math.sin(a * 18) + add) * Math.cos(t);
    return [r * Math.sin(a), 0.516 + (1.041 + add) * Math.sin(t), -0.166 + 1.021 * r * Math.cos(a)];
  };
  fabric(p, kit.black, at, 88, 17);
  for (let i = 0; i < 18; i++) {
    const u = i / 18;
    seam(p, midnight, (t) => at(u, t, 0.015), 0.045, 18);
    seam(p, i % 3 ? ore : oldGold, (t) => at(u, t, 0.051), 0.015, 21);
    for (const v of [0.142, 0.383, 0.63]) bolt(p, at(u + 0.028, v, 0.014), 0.027);
  }
  for (const [i, t] of [0.003, 0.06, 0.113, 0.84, 0.945].entries())
    seam(p, i % 2 ? red : oldGold, (u) => at(u, t, 0.042), i === 1 ? 0.051 : 0.029, 57);
  disk(p, midnight, 0, 1.544, -0.161, 0.163, 0.286, 0.081, 22);
  disk(p, oldGold, 0, 1.602, -0.161, 0.164, 0.186, 0.063, 22);
  ball(p, red, 0, 1.661, -0.161, 0.116, 0.082, 0.116, 14);
  for (let j = 3; j >= 0; j--) {
    const plate = (u: number, v: number, k = 0): XYZ => {
      const a = 0.883 + u * (turn - 1.766),
        h = j + v;
      const r = 1.222 + h * 0.069 + k;
      return [r * Math.sin(a), 0.578 - 0.232 * h + 0.081 * Math.cos(a), r * Math.cos(a) - 0.169];
    };
    fabric(p, j % 2 ? kit.black : kit.plates, plate, 59, 5);
    seam(p, midnight, (u) => plate(u, 1), 0.05, 43);
    seam(p, oldGold, (u) => plate(u, 0.906, 0.026), 0.019, 43);
    for (let i = 0; i <= 15; i++) {
      const u = (i + 0.5) / 16;
      bolt(p, plate(u, 0.138, 0.011), 0.033);
      if (i % 2 === 0)
        for (const d of [-1, 1]) seam(p, orange, (t) => plate(u + d * 0.01, t, 0.042), 0.023, 6);
    }
  }
  const visor = (u: number, v: number): XYZ => {
    const a = (u - 0.5) * 2.278;
    return [
      (1.24 + 0.19 * v) * Math.sin(a),
      0.579 - 0.179 * v + 0.177 * Math.sin(a) ** 2,
      0.056 + (1.019 + 0.378 * v) * Math.cos(a),
    ];
  };
  fabric(p, kit.black, visor, 37, 8);
  seam(p, oldGold, (u) => visor(u, 1), 0.042, 36);
  for (const s of [-1, 1]) {
    const flap = (u: number, v: number, bump = 0): XYZ => [
      s * (0.849 + 0.489 * u + 0.1 * v + 0.116 * Math.sin(u * Math.PI)),
      0.186 + 0.271 * u + 0.564 * v + 0.066 * Math.sin(v * Math.PI),
      0.954 - 0.488 * u + 0.094 * v + 0.104 * Math.sin(u * 3.1) + bump,
    ];
    fabric(p, kit.crimson, flap, 15, 7);
    for (const v of [0, 1]) {
      seam(p, outline, (u) => flap(u, v), 0.042, 14);
      seam(p, oldGold, (u) => flap(u, v, 0.034), 0.024, 14);
      seam(p, oldGold, (u) => flap(v, u), 0.025, 14);
    }
    const boss = group(p, ...flap(0.394, 0.491, 0.049));
    boss.rotation.y = s * 0.59;
    ball(boss, midnight, 0, 0, 0, 0.19, 0.193, 0.038, 16);
    kiku(boss, 0, 0, 0.027, 0.161, 9);
  }
  moon(p);
  return [-1, 1].map((s) => cord(p, 1.186 * s, 0.102, 0.626, 1.45));
}

// A lacquer mask carved in relief. Hollows under each ridge and a rolled
// perimeter give it depth from the side as well as over Genzō's face.
function oni(p: T.Group) {
  const dome = (x: number, y: number) => {
    const g = (dx: number, dy: number) => Math.exp(-dx * dx - dy * dy);
    const u = Math.abs(x);
    return (
      0.275 +
      0.368 * Math.sqrt(Math.max(0, 1 - (x / 0.924) ** 2 - (y / 1.056) ** 2)) +
      0.147 * g((u - 0.39) / 0.33, (y - 0.21 - u * 0.232) / 0.109) -
      0.113 * g((u - 0.348) / 0.194, (y - 0.105) / 0.124) +
      0.183 * g((u - 0.507) / 0.217, (y + 0.135) / 0.139) +
      0.237 * g(x / 0.148, (y + 0.046) / 0.277) +
      0.164 * g(x / 0.238, (y + 0.117) / 0.109) +
      0.097 * g(x / 0.45, (y + 0.52) / 0.283)
    );
  };
  const mask = (u: number, v: number): XYZ => {
    const a = u * turn;
    const x = 0.898 * v * Math.sin(a),
      y = 1.02 * v * Math.cos(a);
    return [x, y, dome(x, y)];
  };
  const p0: number[] = [],
    tri: number[] = [],
    hue: number[] = [];
  const m = 72,
    n = 38;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const pt = mask(j / m, 0.001 + (0.999 * i) / n);
      p0.push(...pt);
      const h = new T.Color(pt[1] < -0.715 ? "#9f2319" : "#c3311a").multiplyScalar(
        0.62 + Math.sin(i * 0.126) * 0.36 + 0.14 * Math.cos(j * 0.46),
      );
      hue.push(h.r, h.g, h.b);
      const k = i * (m + 1) + j;
      if (i && j) tri.push(k - m - 2, k - m - 1, k - 1, k - m - 1, k, k - 1);
    }
  const shell = mesh(p, geometry(p0, tri, hue), "~#ffffff");
  shell.material = (shell.material as T.Material).clone();
  shell.material.side = T.DoubleSide;
  seam(p, outline, (u) => mask(u, 1), 0.045, 68);
  seam(p, ore, (u) => mask(u, 0.989), 0.023, 58);
  ball(p, ash, 0, 0, 0.275, 0.912, 1.022, 0.19, 32);
  ball(p, ink, 0, -0.495, 0.689, 0.583, 0.232, 0.085, 28);
  for (const s of [-1, 1]) {
    const horn: XYZ[] = [
      [0.497 * s, 0.564, 0.628],
      [0.611 * s, 0.77, 0.703],
      [0.647 * s, 1.011, 0.741],
      [0.711 * s, 1.186, 0.698],
      [0.845 * s, 1.287, 0.598],
    ];
    strand(p, outline, horn, [0.209, 0.161, 0.094, 0.056, 0.003], 1, 21, 11);
    strand(
      p,
      lightGold,
      horn.map(([x, y, z]) => [x, y, z + 0.035] as XYZ),
      [0.198, 0.138, 0.089, 0.056, 0.001],
      1,
      21,
      12,
    );
    hoop(p, ore, 0.531 * s, 0.633, 0.701, 0.183, 0.034, 22).rotation.x = 1.267;
    const incline = 0.296 * s;
    ball(p, ink, 0.359 * s, 0.096, 0.608, 0.312, 0.138, 0.068, 22).rotation.z = incline;
    ball(p, "=#ffd45a", 0.359 * s, 0.096, 0.667, 0.215, 0.086, 0.04, 21).rotation.z = incline;
    ball(p, midnight, 0.321 * s, 0.071, 0.693, 0.054, 0.084, 0.023, 12);
    ball(p, "=#fff3bb", 0.298 * s, 0.107, 0.722, 0.018, 0.018, 0.008, 8);
    const brow: XYZ[] = [
      [0.038 * s, 0.143, 0.749],
      [0.245 * s, 0.211, 0.788],
      [0.521 * s, 0.343, 0.76],
      [0.826 * s, 0.438, 0.433],
      [0.93 * s, 0.518, 0.282],
    ];
    strand(p, ink, brow, [0.018, 0.086, 0.103, 0.069, 0.002], 0.56, 20);
    strand(
      p,
      oldGold,
      brow.map(([x, y, z]) => [x, y + 0.054, z + 0.025] as XYZ),
      [0.005, 0.028, 0.052, 0.036, 0.002],
      0.6,
      22,
    );
    ball(p, ink, 0.104 * s, -0.159, 0.933, 0.109, 0.039, 0.037, 15).rotation.z = s * 0.308;
    const curl: XYZ[] = [
      [0.183 * s, -0.247, 0.752],
      [0.398 * s, -0.249, 0.761],
      [0.588 * s, -0.29, 0.668],
      [0.687 * s, -0.21, 0.61],
      [0.731 * s, -0.124, 0.586],
    ];
    strand(p, crimson, curl, [0.01, 0.087, 0.09, 0.04, 0.004], 0.62, 18, 8);
    strand(
      p,
      ink,
      curl.map(([x, y, z]) => [x, y - 0.041, z + 0.029] as XYZ),
      [0.004, 0.033, 0.031, 0.013, 0],
      0.83,
      20,
      7,
    );
    const tusk: XYZ[] = [
      [0.391 * s, -0.605, 0.778],
      [0.478 * s, -0.517, 0.792],
      [0.511 * s, -0.316, 0.818],
      [0.61 * s, -0.204, 0.786],
    ];
    strand(p, ivory, tusk, [0.024, 0.084, 0.055, 0.001], 0.814, 14, 10);
    for (let i = 0; i < 3; i++) {
      const tooth: XYZ[] = [
        [s * (0.062 + 0.118 * i), -0.328, 0.753],
        [s * (0.062 + 0.118 * i), -0.371, 0.796],
        [s * (0.057 + 0.117 * i), -0.501 + 0.032 * i, 0.797],
      ];
      strand(p, "*#f7d8a6", tooth, [0.047, 0.062, 0.007], 0.76, 8, 7);
    }
    strand(
      p,
      vermilion,
      [
        [0, -0.709, 0.703],
        [0.241 * s, -0.671, 0.763],
        [0.482 * s, -0.546, 0.72],
        [0.676 * s, -0.374, 0.536],
      ],
      [0.053, 0.066, 0.059, 0.009],
      0.814,
      13,
    );
    hoop(p, oldGold, 0.838 * s, -0.201, 0.401, 0.127, 0.022);
    ball(p, ore, 0.83 * s, -0.066, 0.432, 0.052, 0.052, 0.044, 10);
  }
  kiku(p, 0, 0.588, 0.598, 0.137, 8);
  return [-1, 1].map((s) => cord(p, 0.854 * s, -0.314, 0.394, 0.91));
}
const ink = "=#231113";
export function masks(actor: T.Group, head: T.Group, kit: Fabrics) {
  const make = (key: "kabuto" | "oni") => {
    const root = group(actor);
    const ties = key === "kabuto" ? kabuto(root, kit) : oni(root);
    root.visible = false;
    return { root, key, ties };
  };
  const hats = [make("kabuto"), make("oni")];
  const anchor = new T.Vector3(),
    position = new T.Vector3(),
    q = new T.Quaternion(),
    k = new T.Quaternion();
  function dress(prop: Prop | undefined, age: number, cue: Cue, held: T.Vector3) {
    const t = Math.min(age, 7.24 - age);
    const wear = ease((t - 2.427) / 0.951);
    for (const { root, key, ties } of hats) {
      root.visible = prop === key && cue.holdingProp;
      if (!root.visible) continue;
      const helmet = key === "kabuto",
        jump = Math.sin(Math.PI * wear);
      const show = cue.show;
      const level = helmet ? -0.381 : -0.201;
      anchor.set(helmet ? -0.932 : -0.826, helmet ? 0.313 : -0.202, helmet ? 0.942 : 0.602);
      position.set(0, helmet ? -0.103 : -0.042, helmet ? -0.084 : 0.661);
      head.localToWorld(position);
      actor.worldToLocal(position);
      head.getWorldQuaternion(q);
      actor.getWorldQuaternion(k);
      q.premultiply(k.invert());
      root.rotation.set(-0.045, 0.326 * Math.sin(age * 3.4), 0.084);
      root.quaternion.slerp(q, wear);
      root.scale.setScalar((0.601 + (helmet ? 0.482 : 0.389) * wear) * (0.035 + 0.965 * show));
      root.position.set(-1.892, -2.588 * (1 - show) + level * show, 1.615);
      root.position.lerp(position, wear);
      root.position.z += jump * (helmet ? 0.586 : 0.602);
      root.position.y += jump * (helmet ? 0.821 : 0.152);
      root.position.x -= jump * 0.128;
      anchor.multiplyScalar(root.scale.x).applyQuaternion(root.quaternion);
      held.copy(root.position).add(anchor);
      held.x += 0.294;
      held.y += 0.286;
      held.z += 0.112;
      for (const [i, tie] of ties.entries()) {
        tie.rotation.z = 0.194 * Math.sin(5.41 * age + i) + 0.34 * jump;
        tie.rotation.x = -0.257 - 0.141 * Math.cos(4.521 * age + i);
      }
    }
    return prop === "kabuto" ? wear : 0;
  }
  return { hats, dress };
}
