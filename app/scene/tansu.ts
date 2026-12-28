import * as T from "three";
import { group, batch, turn, type XYZ } from "./form";
import { bevel, black, brass, gold, ink, lacquer, fire, shop, crest, pedestal, seat } from "./regalia";
import { floor } from "./hakama";
import { railLevel, rim, surface, tableX, tableZ, slot, type Tool } from "../../lib/stagecraft";
const { strand, ball, disk, hoop, box } = shop;
const wine = "~#4c151c",
  cinnabar = "~#b53117",
  ebony = "~#23171c",
  oxblood = "~#781019";
const band = (p: T.Group, y: number, r: number, d: number, c: string, n = 64) => {
  const b = hoop(p, c, 0, y, 0, r, d, n);
  b.rotation.x = Math.PI / 2;
  return b;
};
// Convert repeated carved details under one rigid frame to a few draws.
export function bake(base: T.Group) {
  const merge = (p: T.Object3D) => {
    for (const g of p.children.slice())
      if (g instanceof T.Group) {
        merge(g);
        g.updateMatrix();
        for (const m of g.children.slice()) {
          m.applyMatrix4(g.matrix);
          p.add(m);
        }
        p.remove(g);
      }
  };
  merge(base);
  batch(base);
}
function leg(root: T.Group, angle: number) {
  const foot = group(root);
  foot.rotation.y = angle;
  const y = floor - surface;
  // Black-wood knees turn outwards into gold-capped feet.
  const line: XYZ[] = [
    [0, -0.56, 1.96],
    [0, -1.244, 1.913],
    [0, -2.14, 1.699],
    [0, -3.266, 1.57],
    [0, -3.846, 1.64],
    [0, y + 0.42, 1.956],
    [0, y + 0.26, 1.987],
  ];
  strand(foot, ebony, line, [0.282, 0.214, 0.167, 0.155, 0.145, 0.186, 0.202], 1, 32, 12);
  const trace = (x: number, offset: number) => line.map(([a, b, c]) => [a + x, b, c + offset] as XYZ);
  strand(foot, cinnabar, trace(0, 0.098), [0.209, 0.156, 0.121, 0.092, 0.107, 0.116, 0.107], 1, 28, 8);
  for (const side of [-1, 1]) {
    strand(
      foot,
      brass,
      trace(0.117 * side, 0.143),
      [0.033, 0.026, 0.021, 0.014, 0.017, 0.024, 0.021],
      1,
      26,
      6,
    );
    const p: XYZ[] = [
      [0, -1.816, 1.825],
      [side * 0.207, -1.447, 1.759],
      [side * 0.69, -1.21, 1.688],
      [side * 0.98, -1.072, 1.684],
      [side * 1.173, -0.71, 1.659],
    ];
    strand(foot, wine, p, [0.178, 0.097, 0.083, 0.086, 0.129], 1, 16, 9);
    strand(
      foot,
      gold,
      p.map(([x, y, z]) => [x, y, z + 0.082]),
      0.016,
      1,
      16,
      5,
    );
  }
  for (const [h, z, r, c] of [
    [-0.904, 1.959, 0.264, brass],
    [-1.001, 1.967, 0.248, ebony],
    [-1.052, 1.964, 0.237, gold],
    [y + 0.453, 1.92, 0.211, brass],
    [y + 0.383, 1.959, 0.219, gold],
  ] as const)
    disk(foot, c, 0, h, z, r, r, 0.062, 16);
  bevel(foot, black, 0, y + 0.12, 2, 0.734, 0.22, 0.612, 0.081);
  bevel(foot, brass, 0, y + 0.238, 2, 0.626, 0.063, 0.539);
  bevel(foot, oxblood, 0, y + 0.302, 2, 0.521, 0.092, 0.474);
  ball(foot, ink, 0, y + 0.024, 1.985, 0.463, 0.018, 0.387, 14);
  crest(foot, 0, -1.34, 2.079, 0.126, gold);
}
function apron(p: T.Group) {
  disk(p, ebony, 0, -0.56, 0, 2.325, 2.201, 0.767, 74);
  for (const [y, r, d, c] of [
    [-0.063, 2.39, 0.033, gold],
    [-0.117, 2.464, 0.071, ebony],
    [-0.176, 2.45, 0.048, brass],
    [-0.223, 2.386, 0.053, fire],
    [-0.272, 2.374, 0.033, ink],
    [-0.33, 2.339, 0.053, brass],
    [-0.87, 2.237, 0.035, gold],
    [-0.936, 2.214, 0.047, ink],
    [-0.978, 2.134, 0.043, cinnabar],
    [-1.011, 2.113, 0.017, gold],
  ] as const)
    band(p, y, r, d, c);
  for (let i = 0; i < 12; i++) {
    const g = group(p);
    g.rotation.y = (turn * i) / 12;
    const panel = bevel(g, i % 2 ? wine : oxblood, 0, -0.592, 2.249, 1.129, 0.49, 0.109, 0.04);
    panel.rotation.x = -0.113;
    const face = group(g, 0, -0.583, 2.316);
    face.rotation.x = -0.11;
    for (const s of [-1, 1]) {
      box(face, brass, 0, 0.197 * s, 0, 1.092, 0.018, 0.015);
      const swirl: XYZ[] = [
        [0.085 * s, 0, 0.014],
        [0.181 * s, 0.091, 0.012],
        [0.326 * s, 0.132, 0.013],
        [0.418 * s, 0.055, 0.013],
        [0.362 * s, -0.042, 0.016],
        [0.283 * s, 0.002, 0.013],
        [0.324 * s, 0.053, 0.013],
      ];
      strand(face, gold, swirl, [0.012, 0.022, 0.021, 0.016, 0.013, 0.008], 1, 18, 5);
      strand(
        face,
        brass,
        swirl.map(([x, y, z]) => [x, -y, z]),
        0.011,
        1,
        13,
        5,
      );
      bevel(face, brass, s * 0.519, 0, 0.014, 0.048, 0.416, 0.029);
      for (const a of [-1, 1]) ball(face, gold, s * 0.514, 0.142 * a, 0.037, 0.036, 0.035, 0.021, 8);
    }
    crest(face, 0, 0, 0.029, 0.127, gold);
  }
}
// Thin shoes keep handles upright. They stay behind when a prop is lifted.
export const radiusAt: Record<Tool, number> = {
  kabuto: 0,
  oni: 2.026,
  scroll: 2.047,
  tea: 1.989,
  fan: 2.157,
  drum: 2.001,
  lens: 2.038,
  clap: 2.069,
  katana: 2.093,
  kunai: 2.109,
};
export const upAt: Record<Tool, number> = {
  kabuto: 1.926,
  oni: 1.614,
  scroll: 0.561,
  tea: 0.404,
  fan: 0.497,
  drum: 0.617,
  lens: 0.617,
  clap: 0.514,
  katana: 0.823,
  kunai: 0.765,
};
function dockStand(p: T.Group, key: Tool) {
  const d = group(p);
  d.rotation.y = slot[key];
  const rack = group(d, 0, 0, radiusAt[key]);
  if (key === "kabuto") {
    disk(rack, ebony, 0, 0.113, 0, 1.129, 1.278, 0.206, 36);
    band(rack, 0.084, 1.214, 0.041, brass, 40);
    disk(rack, wine, 0, 0.81, 0, 0.641, 0.914, 1.294, 32);
    for (let i = 0; i < 16; i++) {
      const g = group(rack);
      g.rotation.y = (i * turn) / 16;
      const m = bevel(g, brass, 0, 0.78, 0.788, 0.056, 1.273, 0.041);
      m.rotation.x = -0.211;
    }
    for (const y of [0.289, 1.343]) band(rack, y, y > 0.55 ? 0.698 : 0.893, 0.053, gold, 36);
    disk(rack, ebony, 0, 1.46, 0, 0.982, 0.747, 0.208, 38);
    ball(rack, oxblood, 0, 1.599, 0, 1.08, 0.209, 1.04, 27);
    band(rack, 1.581, 1.053, 0.032, brass, 45);
    disk(rack, wine, 0, 1.847, 0, 0.584, 0.703, 0.532, 28);
    // A tufted silk helmet pad and a braided gold hem.
    band(rack, 1.868, 0.67, 0.029, brass, 38);
    band(rack, 2.03, 0.633, 0.041, ink, 38);
    ball(rack, "~#891b1b", 0, 2.133, 0, 0.691, 0.441, 0.691, 28);
    for (let i = 0; i < 10; i++) {
      const pleat = group(rack);
      pleat.rotation.y = (i * turn) / 10;
      ball(pleat, cinnabar, 0, 2.275, 0.263, 0.176, 0.307, 0.427, 17).rotation.x = 0.64;
      strand(
        pleat,
        wine,
        [
          [0, 2.627, 0.041],
          [0, 2.573, 0.281],
          [0, 2.419, 0.533],
          [0, 2.179, 0.69],
        ],
        0.024,
        1,
        11,
        5,
      );
      ball(pleat, brass, 0, 2.21, 0.69, 0.031, 0.04, 0.019, 7);
    }
    band(rack, 2.158, 0.694, 0.029, gold, 48);
    ball(rack, gold, 0, 2.63, 0, 0.122, 0.039, 0.122, 14);
    return;
  }
  if (key === "tea") {
    disk(rack, black, 0, 0.054, 0, 0.459, 0.37, 0.075, 36);
    band(rack, 0.08, 0.442, 0.02, gold, 40);
    disk(rack, "~#365c59", 0, 0.098, 0, 0.393, 0.409, 0.022, 32);
    band(rack, 0.102, 0.3, 0.013, brass, 30);
    return;
  }
  if (key === "oni" || key === "clap") {
    const mask = key === "oni";
    const w = mask ? 1.14 : 0.96;
    bevel(rack, ebony, 0, 0.085, 0, w, 0.149, 0.529, 0.042);
    bevel(rack, brass, 0, 0.141, 0, w + 0.011, 0.024, 0.526);
    for (const s of [-1, 1]) {
      bevel(rack, wine, s * 0.271, mask ? 0.506 : 0.297, -0.093, 0.099, mask ? 0.82 : 0.369, 0.117);
      ball(rack, gold, s * 0.271, mask ? 0.914 : 0.467, -0.09, 0.068, 0.071, 0.064, 8);
      bevel(rack, brass, s * 0.255, 0.207, 0.194, 0.058, 0.158, 0.062);
    }
    return;
  }
  const r = key === "katana" ? 0.256 : key === "kunai" ? 0.243 : 0.19;
  disk(rack, black, 0, 0.083, 0, r + 0.04, r + 0.11, 0.108, 20);
  band(rack, 0.049, r + 0.097, 0.021, brass, 24);
  const h = key === "kunai" ? 0.37 : key === "katana" ? 0.238 : 0.146;
  disk(rack, wine, 0, 0.123 + h / 2, 0, r, r - 0.045, h, 20);
  band(rack, 0.121 + h, r, 0.023, gold, 24);
  disk(rack, ink, 0, 0.125 + h, 0, r - 0.028, r - 0.028, 0.012, 21);
}

// The vermilion stand is fixed to the apron. It never follows the platter.
export function sideTable(parent: T.Group) {
  const base = group(parent, tableX, surface, tableZ);
  const wheel = group(parent, tableX, surface, tableZ);
  for (let i = 0; i < 4; i++) leg(base, (i + 0.5) * Math.PI * 0.5);
  apron(base);
  const shelf = group(base, 0, -3.431, 0);
  disk(shelf, wine, 0, 0, 0, 1.687, 1.606, 0.181, 48);
  disk(shelf, ebony, 0, 0.086, 0, 1.571, 1.677, 0.063, 48);
  band(shelf, 0.04, 1.684, 0.043, brass);
  band(shelf, -0.081, 1.651, 0.034, ink);
  band(shelf, 0.137, 1.171, 0.015, gold, 48);
  // A pierced flower ornament on the stretcher below the table.
  for (let i = 0; i < 4; i++) {
    const k = group(base);
    k.rotation.y = (i * turn) / 4;
    const disk = group(k, 0, -3.068, 1.159);
    hoop(disk, brass, 0, 0, 0, 0.391, 0.041, 28);
    crest(disk, 0, 0, 0.018, 0.27, gold);
    for (const s of [-1, 1]) {
      const bow: XYZ[] = [
        [0, -0.224, 0],
        [0.47 * s, 0.011, 0],
        [1.02 * s, 0.059, 0.038],
        [1.113 * s, 0.234, 0.031],
      ];
      strand(disk, ebony, bow, 0.056, 1, 16, 6);
      strand(
        disk,
        brass,
        bow.map(([x, y, z]) => [x, y, z + 0.046]),
        0.019,
        1,
        12,
        5,
      );
    }
  }
  const ledge = group(base, seat.x - tableX, -0.543, seat.z - tableZ);
  ledge.rotation.y = 0.472;
  bevel(ledge, ebony, 0, -0.157, -0.29, 1.424, 0.263, 1.893, 0.075);
  bevel(ledge, brass, 0, -0.077, -0.29, 1.435, 0.047, 1.878, 0.053);
  bevel(ledge, lacquer, 0, -0.028, -0.289, 1.417, 0.072, 1.868);
  for (const sign of [-1, 1])
    strand(
      ledge,
      wine,
      [
        [0.419 * sign, -0.254, 0.47],
        [0.419 * sign, -0.601, 0.121],
        [0.419 * sign, -1.202, -0.914],
      ],
      0.087,
      1,
      16,
      7,
    );
  const post = pedestal(base);
  post.position.set(seat.x - tableX, seat.y - surface, seat.z - tableZ);
  post.rotation.y = 0.38;
  post.visible = true;
  post.scale.set(0.806, 0.837, 0.781);
  disk(wheel, lacquer, 0, -0.053, 0, 2.426, 2.415, 0.093, 76);
  disk(wheel, "~#331719", 0, 0, 0, 2.383, 2.378, 0.031, 70);
  for (const [r, w] of [
    [2.409, 0.018],
    [2.329, 0.011],
    [2.285, 0.012],
    [1.591, 0.018],
    [1.541, 0.012],
  ])
    band(wheel, 0.019, r, w, gold, 76);
  for (let i = 0; i < 48; i++) {
    const k = group(wheel);
    k.rotation.y = (i * turn) / 48;
    box(k, brass, 0, 0.02, 2.278, 0.051, 0.016, 0.051).rotation.y = Math.PI / 4;
    if (i % 3 === 0) ball(k, gold, 0, -0.061, 2.427, 0.053, 0.026, 0.014, 8);
  }
  // This rounded rail is part of the rotating deck. The fixed coin
  // bracket clears it. Gold collars make the travel visible edge-on.
  const level = railLevel - surface;
  band(wheel, level, rim, 0.091, ebony, 112);
  band(wheel, level + 0.031, rim, 0.076, oxblood, 112);
  band(wheel, level + 0.092, rim, 0.016, gold, 96);
  for (let i = 0; i < 24; i++) {
    const k = group(wheel);
    k.rotation.y = (i * turn) / 24;
    if (i % 2 === 0) bevel(k, ebony, 0, level - 0.046, 2.691, 0.113, 0.093, 0.691, 0.031);
    disk(k, i % 3 ? brass : gold, 0, level, rim, 0.104, 0.104, 0.064, 14).rotation.z = Math.PI / 2;
    if (i % 3 === 0) ball(k, gold, 0, level + 0.032, rim + 0.102, 0.061, 0.061, 0.029, 10);
  }
  for (const s of Object.keys(slot) as Tool[]) dockStand(wheel, s);
  bake(base);
  bake(wheel);
  return { base, wheel };
}
