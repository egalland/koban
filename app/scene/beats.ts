import * as T from "three";
import { group, turn, clamp, type XYZ } from "./form";
import {
  shop,
  brass,
  black,
  gold,
  fire,
  lacquer,
  blue,
  ink,
  milk,
  ivory,
  crest,
  bevel,
  type Cue,
} from "./regalia";
import { handle } from "./optics";
import { textile, sketch } from "./brocade";
import { series } from "./brush";
const { disk, ball, hoop, strand, mesh, box } = shop;

function cordSide(rim: T.Group, s: number) {
  const point = group(rim, s * 0.409, 0.033, 0);
  ball(point, brass, 0, 0, 0, 0.048);
  hoop(point, gold, 0.021 * s, 0, 0, 0.039, 0.013, 16).rotation.y = Math.PI / 2;
  const striker = group(point);
  ball(striker, black, 0, 0, 0, 0.084, 0.085, 0.084);
  ball(striker, fire, 0, 0, 0, 0.087, 0.078, 0.087);
  for (const a of [-1, 1]) hoop(striker, gold, 0, a * 0.021, 0, 0.084, 0.007, 18).rotation.x = Math.PI / 2;
  ball(striker, gold, 0, 0.081, 0, 0.028);
  const links = [0, 1].map(() => {
    const link = disk(point, "~#efc173", 0, 0, 0, 0.012, 0.013, 1, 7);
    link.userData.live = true;
    return link;
  });
  const start = new T.Vector3(),
    guide = new T.Vector3(),
    out = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const segment = (i: number, from: T.Vector3, to: T.Vector3) => {
    const m = links[i];
    m.position.lerpVectors(from, to, 0.5);
    out.subVectors(to, from);
    m.scale.y = Math.max(0.001, out.length());
    m.quaternion.setFromUnitVectors(up, out.normalize());
  };
  return (turns: number, strength: number, age: number) => {
    const phase = Math.cos(turns - 0.924) * s,
      hit = Math.abs(phase),
      k = Math.sin(turns - 0.924);
    const around = clamp(hit * 1.72),
      z = Math.sign(phase) * around;
    const fallen = (1 - strength) * 0.471 + strength * (0.041 + 0.138 * (1 - hit));
    // The string first wraps the rim, then reaches across one of the skins.
    guide.set(s * (0.055 + 0.169 * (1 - hit) * strength), -0.482 * fallen, 0.263 * z * strength);
    striker.position.set(
      s * ((0.064 + 0.057 * Math.sin(5.11 * age)) * (1 - strength) + (0.362 - 0.557 * hit ** 3) * strength),
      -fallen + 0.069 * k * strength,
      z * (0.308 - 0.017 * hit ** 7) * strength,
    );
    striker.rotation.set(0.61 * phase, 0.38 * k, s * (0.33 + k * strength));
    segment(0, start, guide);
    segment(1, guide, striker.position);
  };
}
export function drum(root: T.Group) {
  handle(root);
  const rim = group(root, -0.072, 0.745, 0);
  disk(rim, lacquer, 0, 0, 0, 0.394, 0.394, 0.35, 44).rotation.x = Math.PI / 2;
  hoop(rim, brass, 0, 0, 0, 0.395, 0.009, 46);
  for (const side of [-1, 1]) {
    disk(rim, ivory, 0, 0, side * 0.174, 0.396, 0.396, 0.056, 48).rotation.x = Math.PI / 2;
    hoop(rim, black, 0, 0, side * 0.19, 0.39, 0.027, 48);
    hoop(rim, gold, 0, 0, side * 0.196, 0.371, 0.014, 48);
    hoop(rim, brass, 0, 0, side * 0.203, 0.299, 0.008, 48);
    disk(rim, "=#98291c", 0, 0, side * 0.205, 0.281, 0.281, 0.011, 42).rotation.x = Math.PI / 2;
    // Raised three-tomoe mon. The taper follows the direction of rotation.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * turn,
        r = (u: number, d: number): XYZ => [Math.sin(a + u) * d, Math.cos(a + u) * d, 0.216 * side];
      const b = r(0, 0.134);
      ball(rim, gold, ...b, 0.092, 0.092, 0.017, 16);
      strand(
        rim,
        gold,
        [r(-0.129, 0.118), r(0.345, 0.172), r(1.09, 0.205), r(1.642, 0.189), r(1.907, 0.158)],
        [0.081, 0.075, 0.034, 0.014, 0.001],
        0.21,
        17,
        7,
      );
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * turn) / 20;
      const at = (d: number, z: number, angle = 0): XYZ => [
        d * Math.sin(a + angle),
        d * Math.cos(a + angle),
        z * side,
      ];
      ball(rim, ink, ...at(0.336, 0.207), 0.013, 0.013, 0.008, 8);
      ball(rim, brass, ...at(0.401, 0.148), 0.024, 0.024, 0.021, 8);
      const h = Math.PI / 20;
      for (const m of [-1, 1]) {
        strand(
          rim,
          m === side ? milk : brass,
          [at(0.398, 0.153), at(0.407, 0.074, h * m * 0.5), at(0.408, -0.147, h * m * 2)],
          0.009,
          1,
          4,
          5,
        );
      }
    }
  }
  const cords = [cordSide(rim, 1), cordSide(rim, -1)];
  return (age: number, s: Cue) => {
    const t = (age - 2.36) * 9.725;
    rim.rotation.y = 0.076 + s.play * 1.39 * Math.sin(t);
    rim.rotation.x = -0.089 + 0.167 * Math.sin(t * 0.51) * s.play;
    for (const swing of cords) swing(t, s.play, age);
  };
}
function blackboard() {
  return textile(640, 284, (c) => {
    c.fillStyle = "#162e39";
    c.fillRect(0, 0, 640, 284);
    const r = series(62);
    for (let i = 0; i < 1713; i++) {
      c.fillStyle = i % 2 ? "#f6dda61a" : "#ffffff10";
      c.fillRect(r() * 640, r() * 284, r() * 20, 1 + r());
    }
    const chalk = "#ffefd1";
    for (const y of [16, 104, 197, 269]) {
      c.fillStyle = "#fff0d9b0";
      c.fillRect(24, y, 592, 3);
    }
    for (const x of [22, 236, 454, 615]) {
      c.fillStyle = chalk;
      c.fillRect(x, 16, 3, 255);
    }
    sketch(
      c,
      "M63 81 L124 33 L96 88 M136 81 L188 30 L175 87 M61 171 L178 138 M75 242 L188 211 M501 221 L566 249 M488 154 L564 156",
      "",
      chalk,
      7,
    );
    sketch(c, "M503 46 Q535 11 554 35 C582 55 525 73 500 95 L567 82", "", chalk, 9);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = "#e4a957";
      c.fillRect(i * 42 + 8, 1, 23, 6);
    }
  });
}
export function slate(root: T.Group) {
  const board = group(root, 0.263, 0.173, -0.048);
  bevel(board, black, 0, -0.121, 0, 1.219, 0.829, 0.111, 0.038);
  bevel(board, blue, 0, -0.121, 0.056, 1.193, 0.793, 0.048, 0.02);
  const drawing = mesh(
    board,
    new T.PlaneGeometry(1.137, 0.573),
    new T.MeshBasicMaterial({ map: blackboard() }),
    0,
    -0.193,
    0.083,
  );
  drawing.userData.live = true;
  bevel(board, brass, 0, -0.495, 0.078, 1.185, 0.033, 0.026);
  for (const s of [-1, 1]) {
    bevel(board, brass, s * 0.589, -0.118, 0.077, 0.025, 0.767, 0.029);
    bevel(board, gold, s * 0.536, -0.484, 0.087, 0.117, 0.052, 0.026);
    ball(board, ink, s * 0.56, -0.486, 0.103, 0.015, 0.013, 0.007, 9);
  }
  ball(board, lacquer, 0.027, -0.182, 0.087, 0.164, 0.164, 0.023, 26);
  hoop(board, gold, 0.027, -0.182, 0.105, 0.156, 0.009, 32);
  crest(board, 0.027, -0.182, 0.111, 0.124, milk);
  const upper = group(board, -0.509, 0.284, 0);
  for (const [p, x, y] of [
    [board, 0, 0.207],
    [upper, 0.509, 0.086],
  ] as const) {
    bevel(p, ink, x, y, 0, 1.244, 0.163, 0.161, 0.021);
    for (let i = -2; i <= 2; i++)
      box(p, milk, x + i * 0.241, y, 0.08, 0.102, 0.127, 0.013).rotation.z = p === board ? -0.427 : 0.427;
    for (const sign of [-1, 1]) {
      bevel(p, gold, x, y + sign * 0.076, 0.082, 1.222, 0.014, 0.018);
      bevel(p, brass, x + sign * 0.601, y, 0.075, 0.045, 0.147, 0.033);
      for (const j of [-1, 1]) ball(p, ink, x + sign * 0.601, y + 0.041 * j, 0.094, 0.009, 0.009, 0.007, 7);
    }
  }
  bevel(board, "~#483033", -0.511, 0.265, 0.09, 0.181, 0.227, 0.049, 0.036);
  hoop(board, gold, -0.51, 0.281, 0.127, 0.077, 0.015, 26);
  ball(board, lacquer, -0.51, 0.281, 0.129, 0.061, 0.061, 0.028);
  disk(board, brass, -0.51, 0.281, 0.162, 0.042, 0.042, 0.024, 6).rotation.x = Math.PI / 2;
  box(board, ink, -0.51, 0.281, 0.176, 0.052, 0.01, 0.006).rotation.z = 0.51;
  for (const a of [-1, 1]) ball(board, gold, -0.512 + 0.052 * a, 0.185, 0.125, 0.014, 0.014, 0.009, 8);
  return (_: number, s: Cue) => {
    const t = s.elapsed;
    upper.rotation.z =
      0.666 * clamp((t + 0.279) / 0.49) * (1 - clamp((t - 0.942) / 0.104)) +
      0.14 * clamp((t - 1.046) / 0.08) * clamp((1.37 - t) / 0.244);
    board.rotation.z = -0.058 + 0.071 * Math.sin(27 * (t - 1.033)) * clamp(1 - Math.abs(t - 1.15) / 0.222);
    board.rotation.y = 0.079 + 0.187 * Math.cos(t * 4.12);
  };
}
