import * as T from "three";
import { group, studio, batch, clamp, geometry, turn } from "./form";
import { blocking, type Prop } from "../../lib/interlude";

const { box, ball, disk, hoop, mesh, profile, strand } = studio();
const black = "~#20161a",
  lacquer = "~#a12114",
  fire = "~#db4420",
  gold = "+#e8a343",
  milk = "=#ffedc7",
  ivory = "*#eac58c",
  ink = "=#28161a",
  blue = "~#1a364c";
export const seat = new T.Vector3(-1.819, -1.233, 2.25);
type Cue = ReturnType<typeof blocking>;

function crest(root: T.Group, x: number, y: number, z: number, r: number, c: string) {
  for (let i = 0; i < 8; i++) {
    const a = (turn * i) / 8;
    ball(
      root,
      c,
      x + r * 0.61 * Math.sin(a),
      y + r * 0.61 * Math.cos(a),
      z,
      r * 0.162,
      r * 0.388,
      r * 0.024,
      10,
    ).rotation.z = -a;
  }
  ball(root, c, x, y, z, r * 0.181, r * 0.181, r * 0.041, 12);
}
function pedestal(root: T.Group) {
  const d = group(root, seat.x, seat.y, seat.z);
  const ledge = (y: number, w: number, h: number, c: string, depth = 0.68) => {
    box(d, c, 0, y, 0, w, h, depth);
  };
  // A pair of fluted legs continues below the lowest mobile crop.
  ledge(-1.748, 0.915, 1.176, black, 0.553);
  ledge(-1.258, 0.973, 0.081, "~#5e231b", 0.636);
  ledge(-1.313, 0.963, 0.027, gold, 0.628);
  for (const s of [-1, 1]) {
    box(d, lacquer, 0.31 * s, -1.839, 0.292, 0.181, 1.026, 0.061);
    box(d, gold, 0.37 * s, -1.839, 0.334, 0.012, 1.026, 0.014);
    ball(d, gold, 0.31 * s, -1.411, 0.326, 0.032, 0.032, 0.019);
  }
  ledge(-0.874, 0.888, 0.73, black, 0.55);
  ledge(-0.863, 0.812, 0.663, lacquer, 0.566);
  for (const [y, w, h, c] of [
    [-0.574, 1.108, 0.06, black],
    [-0.538, 1.136, 0.032, gold],
    [-0.483, 1.164, 0.09, lacquer],
    [-0.432, 1.176, 0.025, fire],
    [-0.397, 1.238, 0.057, black],
    [-0.358, 1.226, 0.017, gold],
    [-1.17, 1.1, 0.063, black],
    [-1.134, 1.039, 0.034, gold],
    [-1.083, 1.028, 0.071, lacquer],
  ] as const)
    ledge(y, w, h, c, 0.72 + h);
  for (const s of [-1, 1]) {
    box(d, gold, 0.375 * s, -0.839, 0.289, 0.019, 0.423, 0.013);
    for (let i = 0; i < 3; i++)
      ball(d, gold, s * (0.476 - 0.077 * i), -0.482, 0.403, 0.019, 0.019, 0.011, 10);
    // Two small brass claws catch the rim without hiding the engraving.
    strand(
      d,
      gold,
      [
        [0.243 * s, -0.367, 0.122],
        [0.183 * s, -0.341, 0.12],
        [0.164 * s, -0.299, 0.063],
        [0.16 * s, -0.246, 0.053],
      ],
      [0.031, 0.033, 0.024, 0.02],
      1,
      10,
    );
    ball(d, gold, 0.16 * s, -0.246, 0.053, 0.029);
  }
  ball(d, black, 0, -0.824, 0.296, 0.203, 0.203, 0.021);
  hoop(d, gold, 0, -0.824, 0.31, 0.187, 0.014);
  crest(d, 0, -0.824, 0.32, 0.153, gold);
  d.visible = false;
  batch(d);
  return d;
}

// The paper and the folding fan carry the same miniature woodblock print.
function print(fan: boolean) {
  const page = document.createElement("canvas");
  const w = (page.width = 640),
    h = (page.height = fan ? 360 : 752);
  const c = page.getContext("2d")!;
  c.scale(w / 640, h / 480);
  const path = (colour: string, d: string) => {
    c.fillStyle = colour;
    c.fill(new Path2D(d));
  };
  const rect = (colour: string, x: number, y: number, a: number, b: number) => {
    c.fillStyle = colour;
    c.fillRect(x, y, a, b);
  };
  const lozenge = (colour: string, x: number, y: number, r: number) => {
    c.beginPath();
    c.arc(x, y, r, 0, turn);
    c.fillStyle = colour;
    c.fill();
  };
  const sky = c.createLinearGradient(0, 0, 0, 440);
  sky.addColorStop(0, "#ecb45c");
  sky.addColorStop(0.51, "#fff0c3");
  sky.addColorStop(0.85, "#e8c28e");
  c.fillStyle = sky;
  c.fillRect(0, 0, 640, 480);
  if (fan) {
    c.translate(82, -28);
    c.scale(0.79, 0.904);
  }
  lozenge("#c32713", 387, 157, 101);
  lozenge("#e14114", 386, 151, 92);
  for (const [x, y, a] of [
    [48, 103, 230],
    [142, 117, 127],
    [378, 185, 196],
    [428, 196, 182],
    [195, 220, 171],
  ]) {
    rect("#ffedb9", x, y, a, 6);
    lozenge("#ffedb9", x, y + 3, 3);
  }
  path("#8aa7a1", "M-50 274 L73 233 L134 253 L218 220 L360 262 L497 209 L564 222 L714 199 V428 H-50Z");
  path("#1d4161", "M-45 337 Q166 280 269 140 L302 145 L327 137 Q393 243 704 331 V421 H-45Z");
  path(
    "#fcf2d5",
    "M152 249 L229 179 L269 140 L302 145 L327 137 Q362 191 445 239 L369 207 L390 236 L321 188 L315 215 L298 185 L212 253 L237 211Z",
  );
  path(
    "#45718b",
    "M265 210 L219 285 L255 269 L247 302 L152 315 L237 240Z M340 225 L394 257 L531 314 L390 293Z",
  );
  path("#20312f", "M-70 286 L40 257 L67 278 L134 281 L225 326 L289 305 L460 337 L706 268 V481 H-70Z");
  for (let i = 0; i < 20; i++) rect(i % 2 ? "#223957" : "#326580", -35, 343 + i * 9, 741, 10);
  for (let i = 0; i < 38; i++)
    rect(
      i % 3 ? "#d09747" : "#f2d79c",
      ((109 * i) % 672) - 40,
      344 + ((29 * i) % 119),
      22 + i * 1.41,
      2 + (i % 3),
    );
  for (const [x, y, a] of [
    [127, 145, 1],
    [176, 174, 0.67],
    [448, 74, 0.68],
    [513, 111, 0.92],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(a, a);
    path("#201319", "M-35 -13 Q-2 -10 0 -2 Q13 -18 37 -18 Q10 -9 1 4 Q-11 -7 -35 -13");
    c.restore();
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  let seed = 38127;
  const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 38500; i++)
    rect(i % 2 ? "#2d070718" : "#ffdeb139", w * noise(), h * noise(), 0.57 + 2.99 * noise(), 1.85);
  if (!fan) {
    const border = 33;
    for (const s of [0, w - border]) rect("#273642", s, 0, border, h);
    for (const s of [0, h - 45]) rect("#8c2514", 0, s, w, 45);
    for (const s of [0, w - 16, border, w - border - 6]) rect("#e8af4b", s, 0, 6, h);
    for (const s of [12, 35, h - 18, h - 46]) rect("#e8af4b", 0, s, w, 6);
    rect("#c33018", w - 126, h - 164, 59, 68);
    c.strokeStyle = "#ffe6aa";
    c.lineWidth = 3;
    c.strokeRect(w - 120, h - 157, 46, 54);
    for (let i = 0; i < 3; i++) rect("#ffe6aa", w - 112 + i * 10, h - 148, 5, 39);
  }
  const map = new T.CanvasTexture(page);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function fan(root: T.Group) {
  const map = print(true);
  const base = group(root, -0.053, -0.121, -0.016);
  const hinge = group(base);
  hinge.scale.setScalar(0.786);
  const panels = 16;
  const paper = new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true });
  // Alternating folds with a separate bamboo rib at every second crease.
  const leaves: T.Group[] = [];
  for (let i = 0; i < panels; i++) {
    const rib = group(hinge);
    const a = (i + 0.5) / panels - 0.5;
    const points: number[] = [],
      shades: number[] = [],
      uv: number[] = [];
    for (const r of [0.478, 1.322]) {
      for (const s of [-1, 1]) {
        const theta = (s * 1.117) / panels;
        const u = (a + (s * 0.5) / panels) * 2.234;
        const deep = (i % 2 === 0 ? s : -s) * 0.033;
        const light = deep > 0 ? 1 : 0.64;
        points.push(r * Math.sin(theta), r * Math.cos(theta), deep * r);
        shades.push(light, light, light);
        uv.push(0.5 + 0.393 * r * Math.sin(u), 0.015 + 0.831 * r * Math.cos(u) - 0.121);
      }
    }
    const panel = mesh(rib, geometry(points, [0, 1, 2, 2, 1, 3], shades, uv), paper);
    panel.userData.live = true;
    for (const [rad, c, w] of [
      [1.317, ink, 0.028],
      [1.281, gold, 0.025],
      [0.485, lacquer, 0.031],
    ] as const)
      box(rib, c, 0, rad, 0.041, (rad * 2.319) / panels, w, 0.011);
    const onEdge = i === 0 || i === panels - 1;
    const wood = group(rib);
    wood.rotation.z = ((onEdge && i === 0 ? 1 : -1) * 1.117) / panels;
    box(wood, onEdge ? black : "#9c5028", 0, 0.66, 0.043, onEdge ? 0.054 : 0.012, 1.367, 0.023);
    box(wood, gold, 0.007, 0.32, 0.056, onEdge ? 0.017 : 0.01, 0.536, 0.009);
    batch(wood);
    batch(rib);
    leaves.push(rib);
  }
  disk(base, black, 0, 0.026, 0, 0.072, 0.052, 0.35).rotation.z = -0.17;
  ball(base, gold, 0, 0, 0.081, 0.072, 0.071, 0.031);
  return (age: number, s: Cue) => {
    const f = clamp(s.show * 1.64 - 0.66);
    const open = 0.02 + 0.98 * f * f * (3 - 2 * f);
    leaves.forEach((g, i) => {
      const offset = (i + 0.5) / panels - 0.5;
      g.rotation.z = -offset * 2.234 * open;
      g.scale.x = open;
      g.position.z = 0.0022 * i * (1 - open);
    });
    hinge.rotation.y = 0.512 * Math.sin(s.elapsed * 8.15) * s.play;
    hinge.rotation.x = 0.108 + 0.215 * s.play * Math.cos(s.elapsed * 8.15);
    base.rotation.z = 0.043 + 0.084 * Math.sin(age * 7.9);
  };
}

function kakemono(root: T.Group) {
  const top = group(root, 0.409, 0.798, -0.037);
  const map = print(false);
  const ends = [group(top), group(top, 0, -1.489)];
  for (const g of ends) {
    disk(g, lacquer, 0, 0, 0, 0.059, 0.059, 1.343).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      disk(g, black, 0.614 * s, 0, 0, 0.079, 0.079, 0.122).rotation.z = Math.PI / 2;
      disk(g, gold, 0.651 * s, 0, 0, 0.084, 0.084, 0.041).rotation.z = Math.PI / 2;
      ball(g, gold, 0.687 * s, 0, 0, 0.043, 0.063, 0.063);
    }
  }
  const sheet = mesh(
    top,
    new T.PlaneGeometry(1.047, 1),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  sheet.userData.live = true;
  const grip = group(root, -0.097, 0, -0.032);
  disk(grip, black, 0, -0.11, 0, 0.061, 0.061, 0.816);
  for (let i = 0; i < 4; i++) disk(grip, gold, 0, 0.185 - i * 0.191, 0, 0.065, 0.065, 0.029);
  return (age: number, s: Cue) => {
    const f = clamp((s.show - 0.59) * 1.295 + 0.52 * s.play);
    const open = 0.08 + 0.92 * f * f * (3 - 2 * f);
    const height = 1.485 * open;
    ends[1].position.y = -height;
    ends[1].position.z = 0.081 * Math.sin(s.elapsed * 6.66);
    ends[1].rotation.x = -open * 9.67;
    sheet.scale.y = Math.hypot(height, ends[1].position.z);
    sheet.position.set(0, -height * 0.5, ends[1].position.z * 0.5);
    sheet.rotation.x = -Math.atan2(ends[1].position.z, height);
    map.repeat.y = open;
    map.offset.y = 1 - open;
    top.position.y = 0.076 + open * 0.724;
    top.rotation.z = 0.049 * Math.sin(age * 4.85);
  };
}

function tea(root: T.Group) {
  const mug = group(root, 0.143, 0.027, -0.131);
  strand(
    mug,
    blue,
    [
      [-0.255, 0.151, 0.043],
      [-0.348, 0.141, 0.029],
      [-0.403, 0.022, 0.035],
      [-0.362, -0.099, 0.044],
      [-0.246, -0.167, 0.052],
    ],
    0.038,
    1,
    18,
  );
  strand(
    mug,
    gold,
    [
      [-0.263, 0.164, 0.071],
      [-0.35, 0.143, 0.066],
      [-0.404, 0.014, 0.072],
      [-0.357, -0.103, 0.074],
      [-0.26, -0.153, 0.077],
    ],
    0.011,
    1,
    18,
  );
  profile(
    mug,
    blue,
    [
      [-0.284, 0.163, 0.163],
      [-0.273, 0.223, 0.223],
      [-0.22, 0.254, 0.254],
      [-0.12, 0.295, 0.295],
      [0.107, 0.306, 0.306],
      [0.232, 0.311, 0.311],
      [0.245, 0.294, 0.294],
      [0.215, 0.281, 0.281],
      [0.105, 0.271, 0.271],
    ],
    40,
  );
  for (const [y, r, d, c] of [
    [0.23, 0.302, 0.018, gold],
    [0.199, 0.308, 0.011, ivory],
    [-0.211, 0.256, 0.013, gold],
    [-0.252, 0.226, 0.016, ivory],
    [0.114, 0.308, 0.01, gold],
  ] as const)
    hoop(mug, c, 0, y, 0, r, d, 44).rotation.x = Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const a = (turn * i) / 24;
    ball(
      mug,
      i % 3 === 0 ? ivory : gold,
      0.308 * Math.sin(a),
      0.154,
      0.308 * Math.cos(a),
      0.009,
      0.023,
      0.009,
      8,
    );
  }
  crest(mug, 0.047, -0.045, 0.301, 0.148, gold);
  for (const i of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      strand(
        mug,
        ivory,
        [
          [i * 0.153, 0.062 - j * 0.067, 0.248],
          [i * 0.202, 0.043 - j * 0.067, 0.213],
          [i * 0.245, 0.07 - j * 0.067, 0.158],
        ],
        [0.004, 0.012, 0.008],
      );
  }
  disk(mug, black, 0, -0.289, 0, 0.202, 0.191, 0.056);
  disk(mug, "~#889838", 0, 0.183, 0, 0.287, 0.287, 0.036, 36);
  hoop(mug, "=#d9df7a", 0, 0.202, 0, 0.27, 0.007).rotation.x = Math.PI / 2;
  const wisps = [-0.128, 0.009, 0.128].map((x, i) => {
    const vapor = group(mug, x, 0.269, 0);
    const mat = new T.MeshBasicMaterial({
      color: 0xfff8d7,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    strand(
      vapor,
      mat,
      [
        [0, 0, 0],
        [0.037, 0.122, 0.01],
        [-0.034, 0.234, -0.007],
        [-0.017, 0.328, 0.04],
        [0.047, 0.491, 0.01],
      ],
      [0.001, 0.021, 0.028, 0.019, 0.001],
      0.64,
      16,
    );
    return { vapor, mat, i };
  });
  return (age: number, s: Cue) => {
    mug.rotation.x = 0.16 - 0.835 * s.play;
    mug.rotation.z = -0.089 - 0.147 * s.play;
    for (const { vapor, mat, i } of wisps) {
      const a = (age * 0.68 + i / 3) % 1;
      mat.opacity = 0.62 * Math.sin(Math.PI * a);
      vapor.position.y = 0.24 + 0.391 * a;
      vapor.rotation.x = -mug.rotation.x;
      vapor.position.z = -0.285 * s.play * a;
      vapor.rotation.z = 0.22 * Math.sin(6.7 * age + i) - mug.rotation.z;
      vapor.scale.y = 0.74 + 0.25 * Math.sin(i + age * 2.445);
    }
  };
}

function handle(root: T.Group) {
  disk(root, black, -0.072, -0.013, 0, 0.054, 0.06, 0.937);
  for (const y of [-0.47, -0.405, 0.154, 0.309, 0.356, 0.401])
    disk(root, gold, -0.072, y, 0, 0.072, 0.072, 0.027);
  for (let i = 0; i < 10; i++)
    disk(root, lacquer, -0.072, -0.353 + 0.037 * i, 0, 0.064, 0.064, 0.024).rotation.z = i % 2 ? 0.28 : -0.28;
}
function glass(root: T.Group) {
  handle(root);
  const lens = group(root, -0.072, 0.717, 0);
  hoop(lens, ink, 0, 0, 0, 0.352, 0.057, 68);
  hoop(lens, gold, 0, 0, 0.017, 0.352, 0.046, 68);
  hoop(lens, milk, 0, 0, 0.061, 0.356, 0.008, 68);
  hoop(lens, black, 0, 0, 0.013, 0.31, 0.016, 68);
  disk(lens, gold, 0, -0.412, 0, 0.076, 0.064, 0.096);
  // A convex transmitting lens. The eye below stays animated and is
  // refracted from the current three.js frame, even when Genzō blinks.
  const crystal = new T.MeshPhysicalMaterial({
    roughness: 0,
    metalness: 0,
    transmission: 1,
    thickness: 1.354,
    ior: 1.498,
    color: 0xf9ffff,
    clearcoat: 0,
    specularIntensity: 0.1,
  });
  ball(lens, crystal, 0, 0, 0, 0.314, 0.314, 0.125, 42);
  strand(
    lens,
    milk,
    [
      [-0.218, 0.108, 0.107],
      [-0.169, 0.167, 0.112],
      [-0.136, 0.193, 0.109],
      [-0.06, 0.223, 0.106],
    ],
    [0.014, 0.028, 0.016, 0.001],
  );
  ball(lens, milk, 0.157, -0.171, 0.103, 0.034, 0.027, 0.014);
  strand(
    lens,
    "=#bce7e0",
    [
      [0.204, -0.154, 0.098],
      [0.254, -0.079, 0.089],
      [0.258, 0.003, 0.091],
    ],
    [0.002, 0.013, 0.001],
  );
  return (age: number, s: Cue) => {
    lens.rotation.y = 0.183 * Math.sin(age * 3.17) * (1 - s.play);
  };
}

function drum(root: T.Group) {
  handle(root);
  const rim = group(root, -0.072, 0.727, 0);
  disk(rim, lacquer, 0, 0, 0, 0.382, 0.382, 0.343, 42).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    disk(rim, ivory, 0, 0, side * 0.164, 0.389, 0.389, 0.064, 42).rotation.x = Math.PI / 2;
    hoop(rim, ink, 0, 0, side * 0.185, 0.385, 0.026, 42);
    hoop(rim, gold, 0, 0, side * 0.188, 0.368, 0.014, 42);
    hoop(rim, lacquer, 0, 0, side * 0.197, 0.298, 0.012, 42);
    ball(rim, lacquer, 0, 0, side * 0.19, 0.243, 0.243, 0.017, 32);
    crest(rim, 0, 0, side * 0.212, 0.214, gold);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * turn;
      ball(rim, ink, 0.338 * Math.sin(a), 0.338 * Math.cos(a), 0.198 * side, 0.013, 0.013, 0.011, 8);
      strand(
        rim,
        black,
        [
          [0.384 * Math.sin(a), 0.384 * Math.cos(a), 0.148 * side],
          [0.393 * Math.sin(a + 0.152), 0.393 * Math.cos(a + 0.152), 0],
        ],
        0.01,
        1,
        1,
        5,
      );
    }
  }
  const cords = [-1, 1].map((side) => {
    const knot = group(rim, side * 0.387, 0.038, 0);
    ball(knot, gold, 0, 0, 0, 0.043);
    disk(knot, black, 0, -0.142, 0, 0.013, 0.012, 0.278);
    ball(knot, fire, 0, -0.286, 0, 0.078, 0.092, 0.078);
    hoop(knot, gold, 0, -0.286, 0, 0.078, 0.009).rotation.x = Math.PI / 2;
    return { knot, side };
  });
  return (age: number, s: Cue) => {
    const spin = (age - 2.36) * 12.047;
    rim.rotation.y = s.play * 1.52 * Math.sin(spin);
    for (const { knot, side } of cords) {
      knot.rotation.z = side * (0.183 + s.play * (0.62 + 1.619 * Math.pow(Math.sin(spin - 0.82), 2)));
      knot.rotation.x = side * 1.096 * s.play * Math.cos(spin - 0.32);
    }
  };
}

function slate(root: T.Group) {
  const board = group(root, 0.263, 0.173, -0.048);
  box(board, black, 0, -0.113, 0, 1.174, 0.806, 0.078);
  box(board, "=#20313d", 0, -0.108, 0.04, 1.122, 0.748, 0.021);
  for (const x of [-0.548, 0.548]) box(board, gold, x, -0.093, 0.052, 0.022, 0.739, 0.017);
  box(board, gold, 0, -0.468, 0.052, 1.103, 0.017, 0.019);
  ball(board, lacquer, 0.006, -0.17, 0.063, 0.187, 0.187, 0.018, 28);
  crest(board, 0.006, -0.17, 0.085, 0.157, milk);
  for (const side of [-1, 1]) {
    for (const i of [0, 1, 2])
      box(board, ivory, side * 0.372, -0.34 + i * 0.124, 0.063, i === 1 ? 0.146 : 0.211, 0.022, 0.008);
  }
  const upper = group(board, -0.509, 0.284, 0);
  for (const [p, x, y] of [
    [board, 0, 0.207],
    [upper, 0.509, 0.073],
  ] as const) {
    box(p, ink, x, y, 0, 1.232, 0.163, 0.108);
    for (let i = -2; i <= 2; i++)
      box(p, milk, x + i * 0.241, y, 0.064, 0.109, 0.145, 0.013).rotation.z = p === board ? -0.427 : 0.427;
    for (const sign of [-1, 1]) box(p, gold, x, y + sign * 0.076, 0.058, 1.231, 0.012, 0.014);
  }
  ball(board, lacquer, -0.51, 0.281, 0.081, 0.099, 0.098, 0.029);
  ball(board, gold, -0.51, 0.281, 0.112, 0.041, 0.041, 0.016);
  return (_: number, s: Cue) => {
    const t = s.elapsed;
    upper.rotation.z =
      0.603 * clamp((t + 0.279) / 0.49) * (1 - clamp((t - 0.942) / 0.104)) +
      0.139 * clamp((t - 1.046) / 0.08) * clamp((1.37 - t) / 0.244);
    board.rotation.z = -0.058 + 0.071 * Math.sin(27 * (t - 1.033)) * clamp(1 - Math.abs(t - 1.15) / 0.222);
  };
}

function insect(root: T.Group) {
  // Indigo forewings with ivory eyespots and a swallowtail. All four wings
  // are on their own joints with a delayed stroke on the hindwings.
  const body = group(root);
  ball(body, ink, 0, 0, 0, 0.028, 0.167, 0.033);
  ball(body, black, 0, 0.116, 0, 0.04, 0.046, 0.039);
  const wings: T.Group[] = [];
  for (const s of [-1, 1]) {
    strand(
      body,
      ink,
      [
        [s * 0.012, 0.121, 0],
        [s * 0.036, 0.166, 0],
        [s * 0.113, 0.22, 0.02],
      ],
      [0.009, 0.007, 0.001],
    );
    for (const k of [0, 1]) {
      const wing = group(body);
      const shell = group(wing);
      shell.scale.x = s;
      const a = k ? -0.87 : 0.71;
      const cell = group(shell, k ? 0.127 : 0.184, k ? -0.114 : 0.111, 0);
      cell.rotation.z = a;
      const w = k ? 0.172 : 0.243,
        h = k ? 0.127 : 0.121;
      ball(cell, ink, 0, 0, 0, w, h, 0.015, 23);
      ball(cell, "=#108794", -0.002, 0, 0.006, w * 0.887, h * 0.78, 0.014, 19);
      ball(cell, "=#5ecdc6", -0.02, 0.013, 0.012, w * 0.684, h * 0.512, 0.012, 21);
      for (let i = -1; i < 2; i++) {
        strand(
          cell,
          ink,
          [
            [-w * 0.853, 0, 0.026],
            [-w * 0.063, h * 0.25 * i, 0.028],
            [0.67 * w, i * h * 0.67, 0.016],
          ],
          [0.011, 0.005, 0.002],
        );
        ball(cell, milk, w * (0.863 - Math.abs(i) * 0.152), i * h * 0.517, 0.018, 0.016, 0.011, 0.006, 10);
      }
      if (k) {
        ball(cell, lacquer, 0.065, -0.031, 0.024, 0.044, 0.032, 0.006, 12);
        ball(cell, gold, 0.065, -0.031, 0.028, 0.022, 0.018, 0.006, 12);
        strand(
          cell,
          ink,
          [
            [0.09, -0.052, 0],
            [0.154, -0.095, 0],
            [0.219, -0.176, 0],
          ],
          [0.024, 0.018, 0.003],
        );
      }
      wings.push(wing);
    }
  }
  batch(body);
  const p = new T.Vector3(),
    target = new T.Vector3();
  return (age: number, s: Cue, origin: T.Group) => {
    const land = clamp((age - 1.024) / 1.517);
    const depart = clamp((age - 4.064) / 1.286);
    const u = 1 - (1 - land) ** 2;
    const v = depart * depart;
    origin.updateWorldMatrix(true, false);
    origin.getWorldPosition(target);
    root.worldToLocal(target);
    target.x -= 0.081;
    target.y += 0.134;
    target.z += 0.161;
    const flutter = Math.sin(age * 10.91);
    p.set(-3.936 - 0.42 * flutter, 0.936 + 0.424 * flutter, 1.79);
    p.lerp(target, u);
    p.y += (1 - u) * 0.123 + 1.231 * Math.sin(land * Math.PI) + depart * 1.019;
    p.x += 0.6 * Math.sin(land * turn) + depart * 0.22;
    p.z += 0.23 * Math.sin(land * turn);
    if (depart > 0) {
      p.lerp(new T.Vector3(3.887, 1.007, 2.4), v);
      p.y += 0.27 * Math.sin(12 * depart);
    }
    body.position.copy(p);
    const fly = 1 - clamp(Math.min((age - 2.37) * 3.822, (4.293 - age) * 3.22));
    body.rotation.z = 0.224 * Math.sin(age * 4.51) - 0.347 - 0.55 * fly;
    body.rotation.x = 0.215 + fly * 0.182;
    body.rotation.y = 0.346 + 0.26 * Math.cos(age * 7.14);
    for (const [i, wing] of wings.entries()) {
      const flap = 0.531 + 0.482 * Math.sin(age * 5.712 - (i % 2) * 0.24);
      wing.rotation.y =
        (i < 2 ? 1 : -1) * ((1 - fly) * flap + fly * (0.41 + 0.855 * Math.sin(age * 33.63 - (i % 2) * 0.44)));
    }
    body.scale.setScalar(clamp((age - 1.051) * 1.792) * clamp((5.15 - age) * 1.742));
  };
}

export function accessories(actor: T.Group, grip: T.Group) {
  const stand = pedestal(actor);
  const onHand = group(grip);
  onHand.scale.setScalar(1 / grip.scale.x);
  const wingRoot = group(actor);
  const fly = insect(wingRoot);
  const entries = [
    ["tea", tea],
    ["fan", fan],
    ["lens", glass],
    ["scroll", kakemono],
    ["drum", drum],
    ["clap", slate],
  ] as const;
  const items = entries.map(([key, make]) => {
    const node = group(onHand);
    const animate = make(node);
    batch(node);
    node.visible = false;
    return { key, node, animate };
  });
  wingRoot.visible = false;
  return (prop: Prop | undefined, age: number, s: Cue) => {
    stand.visible = !!prop;
    stand.position.y = seat.y - (1 - s.stand) * 1.691;
    wingRoot.visible = prop === "butterfly";
    if (wingRoot.visible) fly(age, s, grip);
    for (const { node, key, animate } of items) {
      node.visible = key === prop && s.holdingProp;
      if (node.visible) animate(age, s);
    }
  };
}
