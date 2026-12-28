import * as T from "three";
import { group, studio, geometry, turn, type XYZ, type Ink } from "./form";
import { paper, series } from "./brush";

// Fittings and embroidery share a painted metal finish. Apply it after the
// sweeps have received their individual patina, before merging the rigid meshes.
export const smith = studio();
const { mesh, ball, strand } = smith;
export const outline = "=#211711",
  lightGold = "+#ffd884",
  oldGold = "+#dd9b47",
  deepGold = "+#995221";
const vertex = `
 varying vec3 normalView;
 varying vec3 tone;
 varying vec3 point;
 void main(){
   normalView=normalMatrix*normal;
   tone=pow(max(color,vec3(.0001)),vec3(.4545));
   point=(modelViewMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*vec4(point,1.);
 }`;
const foil = `
 varying vec3 normalView;
 varying vec3 tone;
 varying vec3 point;
 ${paper}
 void main(){
   vec3 N=normalize(normalView);
   float lum=dot(N,normalize(vec3(-.43,.68,.67)));
   float sun=dot(N,normalize(vec3(-.3,.53,.78)));
   float bounce=max(0.,dot(N,normalize(vec3(.48,-.77,.41))));
   float glint=smoothstep(.874,.96,sun)*.17+.35*smoothstep(.976,.99,sun);
   float grad=.42+.245*smoothstep(-.6,.245,lum)+.30*smoothstep(.27,.75,lum)+.1*max(lum,.0);
   grad+=.175*bounce+.12*smoothstep(.8,.96,bounce);
   vec3 c=tone*vec3(grad,grad*.975,grad*.934)*vec3(1.,.98,.97);
   c+=glint*vec3(1.,1.,.835)+grain()*.104;
   c=mix(vec3(.18,.085,.043),c,smoothstep(.081,.295,N.z));
   gl_FragColor=vec4(clamp(c,.0,1.),1.);
 }`;

export function gild(node: T.Object3D) {
  const mat = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: foil, vertexColors: true });
  node.traverse((obj) => {
    if (
      obj instanceof T.Mesh &&
      obj.material instanceof T.MeshPhongMaterial &&
      obj.material.shininess === 46
    ) {
      obj.geometry.deleteAttribute("uv");
      obj.material = mat;
    }
  });
}

// Twelve petals, each cut with a shallow ridge, around a raised circular boss.
export function kiku(p: T.Object3D, x: number, y: number, z: number, r: number, count = 12) {
  const bloom = group(p, x, y, z);
  bloom.scale.setScalar(r);
  for (let i = 0; i < count; i++) {
    const a = (turn * i) / count;
    const dx = Math.sin(a),
      dy = Math.cos(a);
    const petal = (color: Ink, depth: number, length: number, width: number, level: number) => {
      ball(
        bloom,
        color,
        dx * length * 0.565,
        dy * length * 0.565,
        level,
        width,
        length * 0.456,
        depth,
        12,
      ).rotation.z = -a;
    };
    petal("=#603316", 0.116, 1.04, 0.245, -0.065);
    petal(i % 2 ? lightGold : "+#ffcd64", 0.168, 1, 0.214, 0);
    if (!p.userData.compact) {
      strand(
        bloom,
        oldGold,
        [
          [dx * 0.231, dy * 0.231, 0.109],
          [dx * 0.47, dy * 0.47, 0.163],
          [dx * 0.858, dy * 0.858, 0.127],
        ],
        [0.015, 0.026, 0],
        0.57,
        5,
        4,
      );
    }
  }
  ball(bloom, deepGold, 0, 0, 0.066, 0.288, 0.288, 0.192, 14);
  ball(bloom, lightGold, 0, 0, 0.154, 0.227, 0.227, 0.207, 16);
}

// Kōban struck from a shaped blank. The milled edge is part of the rotating
// object. The stamp is raised geometry, including the two wave crests.
export function coin(p: T.Object3D) {
  const blank = group(p);
  const pts: number[] = [],
    tri: number[] = [],
    tones: number[] = [];
  const section = [
    [0, -5, 0.55],
    [0.9, -5, 0.79],
    [0.958, -6.2, 0.89],
    [0.997, -4.4, 0.72],
    [1, 1.7, 0.67],
    [0.993, 3.8, 1],
    [0.98, 5.9, 1.09],
    [0.944, 7.3, 1.14],
    [0.913, 6.6, 0.92],
    [0.9, 4.35, 0.42],
    [0.873, 4.55, 0.8],
    [0.16, 4.84, 0.85],
    [0, 4.86, 0.75],
  ];
  const n = p.userData.compact ? 80 : 192;
  for (let i = 0; i < section.length; i++) {
    const [rad, d, t] = section[i];
    for (let j = 0; j < n; j++) {
      const a = (j * turn) / n;
      const r =
        rad * (1 + 0.0048 * Math.sin(5 * a) + 0.0031 * Math.cos(8 * a) + (i === 4 && j % 2 ? 0.0053 : 0));
      const s = t * (1 + 0.031 * Math.sin(12 * a)) * (i === 4 && j % 2 ? 0.45 : 1);
      pts.push(55 * r * Math.sin(a), 84 * r * Math.cos(a), d);
      tones.push(s * s, s * s, s * s);
      const k = i * n + j,
        l = i * n + ((j + 1) % n);
      if (i) tri.push(k - n, k, l - n, l - n, k, l);
    }
  }
  mesh(blank, geometry(pts, tri, tones), "+#ffbd50");
  const ring = (w: number, h: number, z: number, d: number, c: Ink) => {
    const rim = smith.hoop(blank, c, 0, 0, z, w, d, 64);
    rim.scale.y = h / w;
  };
  ring(55, 84, -1, 1.95, outline);
  ring(48.5, 74, 5.1, 1.26, "=#743b13");
  ring(51.5, 79, 6.72, 1.11, lightGold);
  // The reverse is briefly visible in flight. A single chrysanthemum
  // and a beaded rim distinguish it from the two crests on the obverse.
  ring(51, 78, -6.27, 1.12, lightGold);
  ring(45.2, 69.8, -5.58, 1.28, "=#723b15");
  const reverse = group(blank);
  reverse.rotation.y = Math.PI;
  kiku(reverse, 0, 0, 7.88, 33.6, 16);
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ball(reverse, deepGold, i * 10.1, 50 * s, 5.4, 3.8, 5.5, 1.6, 10);
      ball(reverse, lightGold, i * 10.1, 51 * s, 6.1, 2.77, 3.8, 1.5, 9);
    }
  }
  const R = series(31);
  for (let j = -10; j <= 10; j++) {
    const y = 6.9 * j;
    const w = 46.95 * Math.sqrt(1 - (y / 74) ** 2);
    const inc = R() * 1.25;
    const ends = (l: number, r: number) => {
      if (r - l < 3) return;
      strand(
        blank,
        deepGold,
        [
          [l, y - 1.6, 4.6],
          [r, y - 1.9 + inc, 4.6],
        ],
        1.15,
        0.85,
        1,
        6,
      );
      strand(
        blank,
        "+#f8bf5a",
        [
          [l, y, 4.58],
          [r, y + inc, 4.58],
        ],
        1.81,
        0.93,
        2,
        7,
      );
    };
    const stop = Math.max(
      Math.sqrt(Math.max(0, 23 ** 2 - (Math.abs(y) - 51) ** 2)),
      Math.abs(y) < 17 ? 34 : 1,
    );
    if (stop > 1) {
      ends(-w, -stop);
      ends(stop, w);
    } else ends(-w, w);
  }
  const swell = (base: number, flip: number) => {
    const lines: [number, number][][] = [
      [
        [-39, 2],
        [-29, 15],
        [-14, 17],
        [-2, 11],
        [9, 0],
        [24, -5],
        [35, 0],
        [32, 5],
        [27, 3],
      ],
      [
        [-29, 9],
        [-21, 9],
        [-15, 6],
        [-18, 2],
        [-23, 3],
      ],
      [
        [-7, 14],
        [6, 9],
        [17, -1],
        [28, -2],
      ],
    ];
    lines.forEach((row, i) => {
      const wave = (depth: number, lift: number): XYZ[] =>
        row.map(([x, y]) => [x * flip, y * flip + lift + base, depth]);
      const widths = i === 0 ? [0.2, 2.4, 3.5, 3.7, 2.4, 2.7, 0.93] : [0.1, 2.73, 2.29, 0.5];
      strand(
        blank,
        "=#643412",
        wave(5.5, -1.3),
        widths.map((v) => v * 1.25),
        1,
        19,
        7,
      );
      strand(blank, lightGold, wave(7.5, 0), widths, 0.95, 21, 8);
    });
  };
  swell(1, 1);
  swell(-1, -1);
  kiku(blank, 0, 50, 6.82, 21.72);
  kiku(blank, 0, -50, 6.82, 21.72);
  const strokes: XYZ[] = [
    [-42, 38, 5.6],
    [-37, 45, 5.6],
    [-35, 44, 5.6],
  ];
  for (const s of [-1, 1]) {
    strand(
      blank,
      oldGold,
      strokes.map(([x, y, z]) => [s * x, s * y, z]),
      [0, 2.3, 0.2],
      1,
      6,
      6,
    );
    ball(blank, lightGold, s * 24, s * 34, 6.3, 3.3, 3.3, 2.5, 10);
    ball(blank, lightGold, s * 30, s * 31, 6.3, 1.9, 1.9, 2, 8);
  }
  return blank;
}
