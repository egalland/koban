import * as T from "three";
import { group, turn, geometry, clamp } from "./form";
import { series } from "./brush";
import { sketch, textile } from "./brocade";
import { shop, ink, black, milk, gold, blue, type Cue } from "./regalia";
const { strand, ball, mesh } = shop;

function scales(hind: boolean) {
  return textile(384, 384, (g) => {
    const col = g.createLinearGradient(46, 8, 351, 306);
    col.addColorStop(0, "#153553");
    col.addColorStop(0.275, "#41e9c4");
    col.addColorStop(0.463, "#26b0b2");
    col.addColorStop(0.722, "#195599");
    col.addColorStop(0.77, "#11192f");
    col.addColorStop(0.997, "#110e21");
    g.fillStyle = col;
    g.fillRect(0, 0, 384, 384);
    const rand = series(155);
    const dot = (x: number, y: number, r: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, turn);
      g.fill();
    };
    for (let i = 0; i < 1180; i++)
      dot(rand() * 384, rand() * 384, 0.5 + rand() * 1.7, i % 3 ? "#fffea240" : "#002b4896");
    for (let j = 0; j <= 8; j++) {
      const y = j * 48;
      sketch(g, `M0 193 Q146 ${y * 0.67 + 84} 221 ${y} L384 ${y}`, "", "#121929", 7);
      sketch(g, `M127 ${y * 0.68 + 74} Q240 ${y - 4} 341 ${y - 4}`, "", "#8ffff5", 1.8);
      if (j === 8) continue;
      dot(329, y + 26, 15, "#f5cb6b");
      dot(325, y + 23, 9, "#fff9c6");
      dot(362, y + 29, 6, "#fff1c4");
    }
    sketch(g, "M106 4 Q186 96 166 221 Q173 311 101 375", "", "#112837", 8);
    sketch(g, "M308 0 Q265 94 283 186 T277 386", "", "#10152c", 13);
    if (hind) {
      for (const [x, y, a] of [
        [232, 143, 54],
        [244, 243, 29],
      ]) {
        dot(x, y, a, "#131624");
        dot(x, y, a * 0.84, "#ee4817");
        dot(x - 4, y, a * 0.55, "#ffd254");
        dot(x - 10, y + 6, a * 0.411, "#110e23");
        dot(x - 11, y - 3, a * 0.194, "#ffffd5");
      }
    }
    sketch(g, "M0 2 H384 M0 382 H384 M381 0 V384", "", "#171526", 20);
  });
}
function wing(hind: boolean) {
  // Radiating cross sections follow a scalloped outline in three dimensions.
  // The secondary pair has a separate trailing lobe and a swallowtail.
  const path = hind
    ? [
        [0.045, -0.112],
        [0.068, -0.171],
        [0.087, -0.212],
        [0.126, -0.216],
        [0.151, -0.189],
        [0.171, -0.209],
        [0.209, -0.17],
        [0.253, -0.176],
        [0.271, -0.137],
        [0.302, -0.137],
        [0.321, -0.089],
        [0.336, -0.046],
        [0.321, 0.006],
        [0.299, 0.052],
        [0.258, 0.086],
      ]
    : [
        [0.247, -0.033],
        [0.316, -0.015],
        [0.336, 0.04],
        [0.381, 0.07],
        [0.378, 0.122],
        [0.419, 0.154],
        [0.409, 0.198],
        [0.437, 0.243],
        [0.449, 0.316],
        [0.464, 0.394],
        [0.434, 0.412],
        [0.37, 0.403],
        [0.288, 0.364],
        [0.218, 0.326],
        [0.14, 0.238],
        [0.092, 0.166],
      ];
  const outline = new T.CatmullRomCurve3(path.map(([x, y]) => new T.Vector3(x, y, 0)));
  const pts: number[] = [],
    tri: number[] = [],
    st: number[] = [],
    colors: number[] = [];
  const height = 36,
    length = 8;
  for (let j = 0; j <= height; j++) {
    const v = j / height,
      pt = outline.getPoint(v);
    for (let i = 0; i <= length; i++) {
      const u = i / length,
        r = 0.021 + u * 0.979;
      const vein = Math.cos(v * turn * 8);
      const z = 0.059 * Math.sin(u * Math.PI) - 0.011 * vein * u + 0.069 * u * v * v;
      pts.push(r * pt.x, r * pt.y, z);
      st.push(u, v);
      const tone = 0.822 + 0.117 * Math.cos(4.44 * v) + 0.072 * vein;
      colors.push(tone, tone, tone * 1.082);
      if (j && i) {
        const k = j * (length + 1) + i,
          n = length + 1;
        tri.push(k - n - 1, k - n, k - 1, k - 1, k - n, k);
      }
    }
  }
  return geometry(pts, tri, colors, st);
}

export function insect(root: T.Group) {
  const perch = group(root),
    body = group(perch, 0, 0.137, 0);
  ball(body, ink, 0, -0.021, 0, 0.038, 0.139, 0.04);
  ball(body, blue, 0, 0.063, 0.001, 0.044, 0.063, 0.045);
  ball(body, black, 0, 0.123, 0, 0.043, 0.041, 0.046);
  for (let i = 0; i < 5; i++) {
    const r = 0.034 - i * i * 0.00065;
    ball(body, i % 2 ? gold : "~#347382", 0, -0.011 - 0.026 * i, 0.002, r, 0.009, r, 10);
  }
  const wings: T.Group[] = [];
  const surface = [wing(false), wing(true)];
  const pigments = [false, true].map(
    (hind) =>
      new T.MeshPhongMaterial({
        map: scales(hind),
        vertexColors: true,
        side: T.DoubleSide,
        shininess: 27,
        specular: 0x6da5a2,
      }),
  );
  for (const s of [-1, 1]) {
    strand(
      body,
      ink,
      [
        [s * 0.016, 0.122, 0],
        [s * 0.036, 0.18, 0],
        [s * 0.113, 0.242, 0.053],
        [s * 0.144, 0.245, 0.067],
      ],
      [0.007, 0.006, 0.003, 0.003],
    );
    ball(body, black, s * 0.144, 0.245, 0.067, 0.012, 0.014, 0.011, 9);
    ball(body, "~#0e5e73", s * 0.034, 0.134, 0.021, 0.015, 0.022, 0.017, 13);
    ball(body, milk, s * 0.035, 0.141, 0.037, 0.006);
    for (let leg = 0; leg < 3; leg++) {
      const spread = 0.046 + 0.036 * leg;
      strand(
        body,
        ink,
        [
          [s * 0.016, 0.052 - leg * 0.026, 0],
          [s * spread, -0.026, 0.051 - leg * 0.04],
          [s * (spread - 0.021), -0.114, 0.042 - leg * 0.04],
          [s * (spread + 0.021), -0.137, 0.063 - leg * 0.041],
        ],
        [0.01, 0.009, 0.006, 0.004],
        1,
        8,
        5,
      );
    }
    for (const k of [0, 1]) {
      const arm = group(body, 0.019 * s, 0.042 - k * 0.037, 0.011 - k * 0.025);
      const membrane = mesh(arm, surface[k], pigments[k]);
      membrane.scale.x = s;
      membrane.userData.live = true;
      if (k) {
        strand(
          arm,
          ink,
          [
            [s * 0.117, -0.129, 0.031],
            [s * 0.136, -0.207, 0.018],
            [s * 0.214, -0.299, 0.009],
            [s * 0.237, -0.332, 0.023],
          ],
          [0.026, 0.021, 0.012, 0.002],
        );
        ball(arm, "=#f79227", s * 0.209, -0.294, 0.016, 0.011, 0.021, 0.013, 8).rotation.z = s * 0.51;
      }
      wings.push(arm);
    }
  }
  // The toes, not the centre of the insect, meet the moving fingertip.
  const contact = new T.Vector3(),
    out = new T.Vector3(3.728, 1.007, 2.4);
  return (age: number, s: Cue, finger: T.Group) => {
    const land = clamp((age - 1.024) / 1.517),
      depart = clamp((age - 4.064) / 1.286);
    const u = 1 - (1 - land) ** 2,
      v = depart ** 2;
    finger.localToWorld(contact.set(106, 73, 37));
    root.worldToLocal(contact);
    const t = age * 10.91;
    const p = perch.position.set(-3.936 - 0.42 * Math.sin(t), 0.796 + 0.317 * Math.sin(t), 1.79);
    p.lerp(contact, u);
    p.y += 1.078 * Math.sin(land * Math.PI) + depart * 1.079;
    p.x += 0.59 * Math.sin(land * turn) + depart * 0.22;
    p.z += 0.23 * Math.sin(land * turn);
    if (depart > 0) {
      p.lerp(out, v);
      p.y += 0.248 * Math.sin(12 * depart);
    }
    const fly = 1 - clamp(Math.min((age - 2.37) * 3.822, (4.293 - age) * 3.22));
    perch.rotation.z = 0.174 * Math.sin(age * 4.51) - 0.253 - 0.63 * fly;
    perch.rotation.x = 0.25 + fly * 0.182;
    perch.rotation.y = 0.161 + 0.175 * Math.cos(age * 7.14);
    for (const [i, w] of wings.entries()) {
      const flap = 0.483 + 0.401 * Math.sin(age * 5.712 - (i % 2) * 0.24);
      const a = age * 28.43 - (i % 2) * 0.55;
      const angle = (1 - fly) * flap + fly * (0.41 + 0.855 * Math.sin(a));
      w.rotation.y = (i < 2 ? 1 : -1) * angle;
      w.rotation.z = (i < 2 ? -1 : 1) * (0.06 * Math.sin(a) * fly + 0.043 * Math.sin(age * 6.02));
    }
    perch.scale.setScalar(clamp((age - 1.051) * 1.792) * clamp((5.19 - age) * 1.751));
  };
}
