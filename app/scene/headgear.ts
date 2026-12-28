import * as T from "three";
import { group, turn, type XYZ } from "./form";
import { smith, oldGold, lightGold, outline, kiku } from "./engraving";
import { fabric, seam, midnight, red, orange, ore, bolt, type Fabrics } from "./tailor";
import { cord } from "./regalia";
import { glaze } from "./brocade";
import daemon from "./oni-relief.json";

const { mesh, ball, hoop, disk } = smith;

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
// Game mesh adapted from Oni Daemon 2.4.4. Packed, quantized positions,
// original sculpt normals and painted vertex patina, one draw for all 7 parts.
const decode = (encoded: string) => Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer;
export function oni(p: T.Group) {
  const model = new T.BufferGeometry();
  const points = new Int16Array(decode(daemon.p));
  model.setAttribute(
    "position",
    new T.BufferAttribute(
      Float32Array.from(points, (x) => x / 8192),
      3,
    ),
  );
  model.setAttribute("normal", new T.BufferAttribute(new Int8Array(decode(daemon.n)), 3, true));
  const pigment = new Uint8Array(decode(daemon.c));
  const color = Float32Array.from(pigment, (c, i) =>
    Math.min(1, Math.pow(c / 255, 0.919) * (i % 3 === 0 ? 1.31 : 1.04)),
  );
  model.setAttribute("color", new T.BufferAttribute(color, 3));
  model.setIndex(new T.BufferAttribute(new Uint16Array(decode(daemon.f)), 1));
  const varnish = glaze({
    vertexColors: true,
    specular: 0x462e22,
    shininess: 39,
    side: T.DoubleSide,
  });
  const shell = new T.Mesh(model, varnish);
  p.add(shell);
  shell.userData.live = true;
  const ties = [];
  for (const sign of [-1, 1]) {
    const loop = group(p, sign * 0.804, -0.136, 0.122);
    hoop(loop, ore, 0, 0, 0, 0.076, 0.019, 18);
    ball(loop, outline, 0, 0.071, 0.003, 0.054, 0.041, 0.045, 10);
    ties.push(cord(loop, 0, -0.076, 0.007, 0.913));
  }
  return ties;
}
