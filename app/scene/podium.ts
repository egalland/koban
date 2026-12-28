import * as T from "three";
import { group, turn, geometry, type Ink } from "./form";
import { floor } from "./hakama";
import { shop, brass, gold, ink, black, bevel } from "./regalia";
import { bake } from "./tansu";
import { tableX, tableZ } from "../../lib/stagecraft";
const { mesh, ball, box } = shop;
export const focusX = -2.107;
const end = 2.972;
export function dais(root: T.Object3D) {
  const deck = group(root, focusX, floor - 0.022, 0);
  const edge = (angle: number, r: number, s: number) => [end * s + r * Math.sin(angle), r * Math.cos(angle)];
  const ring = (c: Ink, r1: number, y1: number, r2: number, y2: number) => {
    const pts: number[] = [],
      tri: number[] = [];
    for (const s of [-1, 1])
      for (let i = 0; i <= 62; i++) {
        const a = turn * (i / 124 + (s === 1 ? 0 : 0.5));
        const [x, z] = edge(a, r1, s),
          [x2, z2] = edge(a, r2, s);
        pts.push(x, y1, z, x2, y2, z2);
        const k = pts.length / 3 - 2,
          l = (k + 2) % 252;
        tri.push(k, l, k + 1, k + 1, l, l + 1);
      }
    mesh(deck, geometry(pts, tri), c);
  };
  const dark = "~#27161a";
  ring(ink, 3.126, -0.362, 3.192, -0.321);
  ring(brass, 3.192, -0.321, 3.216, -0.291);
  ring(dark, 3.216, -0.291, 3.238, -0.233);
  ring("~#a02816", 3.238, -0.233, 3.26, -0.123);
  ring(gold, 3.26, -0.123, 3.264, -0.09);
  ring(black, 3.264, -0.09, 3.244, -0.022);
  ring(brass, 3.244, -0.022, 3.181, 0.004);
  ring(dark, 3.181, 0.004, 3.022, 0.008);
  ring(gold, 3.022, 0.008, 2.994, 0.009);
  ring("*#4c2620", 2.994, 0.009, 2.843, 0.009);
  ring(brass, 2.843, 0.009, 2.83, 0.009);
  ring("*#422524", 2.83, 0.009, 0, 0.009);
  box(deck, "*#412321", 0, -0.045, 0, 2 * end, 0.112, 5.646);
  for (let i = -5; i <= 5; i++) {
    const h = i * 0.508;
    const d = end + Math.sqrt(2.83 * 2.83 - h * h);
    box(deck, ink, 0, 0.012, h, d * 2, 0.004, 0.012);
    for (let j = 0; j < 4; j++)
      box(
        deck,
        "*#62382e",
        1.3 * Math.sin(i + j),
        0.012,
        h + 0.072 + 0.103 * j,
        (d - 0.36) * (0.586 + 0.62 * Math.sin(i * 0.615 + j * 0.641)),
        0.004,
        0.012,
      );
  }
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      ball(deck, gold, i * 0.517, -0.178, s * 3.25, 0.049, 0.043, 0.024, 8);
      box(deck, brass, i * 0.517, 0.013, s * 3.102, 0.064, 0.013, 0.064).rotation.y = 0.7854;
    }
    for (let i = 0; i < 20; i++) {
      const t = ((i + 0.5) * Math.PI) / 20 + (s < 0 ? Math.PI : 0);
      const [x, z] = edge(t, 3.248, s);
      ball(deck, gold, x, -0.177, z, 0.04, 0.043, 0.04, 8);
      const [u, v] = edge(t, 3.093, s);
      box(deck, brass, u, 0.01, v, 0.057, 0.016, 0.057).rotation.y = 0.7854 + t;
    }
  }
  for (const side of [1, -1]) {
    const tag = group(deck, 0, -0.164, side * 3.24);
    tag.rotation.y = side < 0 ? Math.PI : 0;
    bevel(tag, ink, 0, 0, 0, 1.321, 0.256, 0.078, 0.073);
    for (const s of [-1, 1]) bevel(tag, brass, s * 0.381, 0, 0.04, 0.38, 0.023, 0.013);
    for (let i = -1; i <= 1; i++) box(tag, gold, i * 0.135, 0, 0.049, 0.066, 0.071, 0.021).rotation.z = 0.785;
  }
  ball(deck, "=#240f12", tableX - focusX, 0.017, tableZ, 2.637, 0.01, 2.49, 40);
  bake(deck);
  return deck;
}
