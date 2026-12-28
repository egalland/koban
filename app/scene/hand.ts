import { gripSurface, phalanges, jointShader, type ShapeHand } from "./prehension";
import * as T from "three";
import { group, geometry, clamp, turn, type XYZ } from "./form";
import { Brush, print, radius, type XY } from "./brush";
import { coin } from "./engraving";

type Section = [number, number, number, number, number];
const extent = 464;
const umid = 951,
  vmid = 484;
const shader = `
 uniform float handling;
 varying vec4 nail;
 void main(){
   vec3 N=normalize(normalView);
   vec3 pigmentColor=texture2D(pigment,st).rgb;
   if(handling>.001 && nail.w>.1){
     float s=length(vec2((nail.x-.829)*10.61,nail.y*1.418));
     float side=smoothstep(.04,.571,nail.z);
     vec3 k=mix(pigmentColor,vec3(.882,.571,.341),.26);
     // Articulated wrinkles at the two interphalangeal joints.
     float crease=abs(nail.x-.016*nail.y*nail.y-.507);
     crease=min(crease,abs(nail.x-.014*nail.y*nail.y-.674));
     k*=1.-.411*(1.-smoothstep(.004,.016,crease))*(.456+.544*side);
     k=mix(k,vec3(.479,.212,.113),side*(1.-smoothstep(.93,1.08,s)));
     vec3 shell=vec3(.984,.764,.532)+.16*smoothstep(.841,.914,nail.x);
     k=mix(k,shell,side*(1.-smoothstep(.801,.929,s)));
     k+=vec3(.095,.106,.08)*side*(1.-smoothstep(.051,.213,s));
     pigmentColor=mix(pigmentColor,k,handling);
   }
   float light=dot(N,normalize(vec3(-.44,.78,.62)));
   float key=dot(N,normalize(vec3(-.38,.54,.79)));
   float rim=dot(N,normalize(vec3(.82,.36,.33)));
   float shadow=.553+.233*smoothstep(-.46,.21,light)+.07*smoothstep(-.011,.03,light);
   shadow+=.09*smoothstep(.35,.68,light)+.078*max(0.,light);
   vec3 c=pigmentColor*vec3(shadow+.037,shadow,shadow*.987);
   c+=vec3(.113,.079,.051)*smoothstep(.85,.949,key)*pigmentColor.r;
   c+=vec3(.212,.146,.069)*smoothstep(.78,.89,rim)*(1.-smoothstep(.18,.7,N.z));
   c=mix(vec3(.154,.071,.047),c,smoothstep(.091,.309,N.z));
   gl_FragColor=vec4(clamp(sidelight(c,N)+grain()*.083,.0,1.),1.);
 }`;
function weatheredSkin() {
  const ink = "#441f18",
    umber = "#763414",
    lip = "#fff1cd",
    warm = "#e59656",
    blush = "#bd663e";
  const b = new Brush(1024, extent, "#d7834b"),
    R = b.rand;
  const wash = (color: string, x: number, y: number, w: number, h: number, a = 0) =>
    b.wash(color, x - umid, vmid - y, w, h, -a);
  const mark = (color: string, path: XY[], d: number | number[], rag = 0.15) =>
    b.pen(
      color,
      path.map(([x, y]) => [x - umid, vmid - y]),
      d,
      rag,
    );
  const oval = (color: string, x: number, y: number, w: number, h: number, a = 0) =>
    b.dot(color, x - umid, vmid - y, w, h, -a);
  wash("#8d361a", 951, 557, 94, 149, 0.4);
  wash("#fac588", 866, 559, 46, 93, 0.2);
  wash("#eeab68", 913, 524, 52, 68);
  wash("#e9a76e", 1048, 423, 26, 38, 0.78);
  wash("#783819", 971, 484, 77, 66);
  wash("#783819", 958, 389, 59, 25, -0.28);
  wash("#8d3b1a", 942, 507, 46, 30, -0.31);
  wash("#efac69", 901, 585, 32, 115, 0.56);
  wash("#fff2c5", 966, 352, 78, 13, -0.25);
  wash("#f3b372", 1005, 345, 46, 29, -0.16);
  wash("#efac69", 945, 371, 22, 32, 0.59);
  wash("#ffe3a3", 937, 401, 68, 17, -0.22);
  wash("#e69c6c", 997, 437, 21, 31, -0.42);
  wash("#fbca8e", 956, 439, 64, 16, 0.21);
  wash("#ffcd89", 895, 427, 56, 22, -0.06);
  wash("#fac18d", 894, 457, 64, 23, 0.09);
  wash("#f8be85", 941, 464, 38, 19, 0.19);
  wash("#f2a060", 962, 483, 46, 21);
  for (let i = 0; i < 1180; i++) {
    const x = 828 + R() * 244,
      y = 329 + R() * 337,
      a = R() * 0.8 - 0.42;
    oval(R() > 0.52 ? "#fff0c72f" : "#53240c22", x, y, 0.24 + R() * 1.8, 0.14 + R() * 0.55, a);
  }
  const hatch = (x: number, y: number, dx: number, dy: number, len: number, angle: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const u = x + i * dx + R() * 2,
        v = y + i * dy + R() * 3,
        t = angle + R() * 0.24 - 0.12,
        l = len * (0.48 + R() * 0.97),
        c = Math.cos(t) * l,
        s = Math.sin(t) * l;
      mark(
        R() > 0.2 ? "#5923187d" : "#f2ae626e",
        [
          [u, v],
          [u + 0.56 * c, v + s * 0.62],
          [u + c, v + s],
        ],
        0.5 + R() * 0.66,
      );
    }
  };
  hatch(961, 358, 1.53, 0.1, 10, 1.21, 17);
  hatch(997, 357, 2, -0.08, 9, 1.28, 12);
  hatch(911, 407, 1.3, -0.05, 9, -0.9, 14);
  hatch(943, 411, 1.7, -0.34, 8, -0.84, 11);
  hatch(927, 452, 2, 0.19, 9, -1.23, 11);
  hatch(914, 470, 1.24, 0.34, 12, 1.38, 14);
  hatch(1005, 484, 1.2, -1.45, 17, -2.14, 21);
  hatch(963, 489, 1.4, -0.01, 31, 1.01, 28);
  hatch(944, 535, 1.6, -0.5, 31, -0.82, 34);
  hatch(932, 523, 1.35, 0.27, 12, -1.86, 16);
  hatch(879, 562, 1.7, -0.51, 13, 1.02, 25);
  hatch(894, 633, 2, -0.92, 33, -1.1, 29);
  hatch(892, 601, 1.51, -0.5, 22, -1.19, 21);
  hatch(865, 529, 1.72, 0.44, 19, 1.17, 10);

  const crease = (path: XY[], width: number, tone = umber) => {
    mark(
      lip + "82",
      path.map(([x, y]) => [x + 0.15, y + 1.23]),
      width * 0.78,
    );
    mark(tone, path, width);
  };
  // Folds of the thenar eminence, along the outer palm and onto the wrist.
  crease(
    [
      [889, 482],
      [899, 494],
      [920, 501],
      [931, 499],
    ],
    2.6,
    ink,
  );
  crease(
    [
      [892, 498],
      [903, 505],
      [918, 506],
    ],
    2.12,
    ink,
  );
  crease(
    [
      [888, 509],
      [900, 515],
      [917, 512],
      [929, 505],
    ],
    2.45,
    ink,
  );
  crease(
    [
      [903, 523],
      [916, 518],
      [924, 511],
    ],
    1.13,
  );
  crease(
    [
      [928, 497],
      [941, 524],
      [941, 545],
      [931, 568],
    ],
    2.23,
    ink,
  );
  crease(
    [
      [921, 519],
      [928, 537],
      [927, 550],
    ],
    1.02,
  );
  crease(
    [
      [875, 525],
      [877, 541],
      [888, 555],
    ],
    1.16,
  );
  crease(
    [
      [877, 556],
      [888, 564],
      [903, 565],
      [919, 559],
    ],
    1.37,
  );
  crease(
    [
      [864, 565],
      [883, 575],
      [912, 571],
      [931, 561],
    ],
    1.78,
  );
  crease(
    [
      [876, 581],
      [890, 584],
      [908, 577],
    ],
    1.3,
  );
  crease(
    [
      [967, 542],
      [980, 517],
      [986, 490],
      [983, 474],
    ],
    1.92,
  );
  crease(
    [
      [980, 537],
      [988, 513],
      [998, 500],
    ],
    0.92,
  );
  crease(
    [
      [887, 582],
      [868, 604],
      [855, 624],
    ],
    1.81,
  );
  crease(
    [
      [922, 568],
      [900, 612],
      [878, 665],
    ],
    1.94,
  );
  crease(
    [
      [912, 575],
      [901, 605],
      [897, 613],
    ],
    0.88,
  );
  crease(
    [
      [942, 567],
      [920, 592],
      [897, 641],
    ],
    1.07,
  );
  crease(
    [
      [1033, 431],
      [1024, 437],
      [1017, 452],
    ],
    1.4,
  );
  crease(
    [
      [1014, 437],
      [1023, 450],
      [1038, 452],
    ],
    1.84,
    ink,
  );
  crease(
    [
      [1010, 448],
      [1020, 455],
      [1036, 454],
    ],
    1.01,
  );
  crease(
    [
      [1009, 460],
      [1013, 478],
      [1003, 490],
    ],
    1.39,
  );
  crease(
    [
      [966, 352],
      [970, 361],
      [980, 365],
    ],
    1.54,
  );
  crease(
    [
      [952, 353],
      [954, 359],
      [960, 366],
    ],
    1.61,
  );
  crease(
    [
      [978, 342],
      [981, 354],
      [992, 360],
    ],
    0.83,
  );
  crease(
    [
      [986, 341],
      [987, 350],
      [993, 357],
    ],
    1.36,
  );
  crease(
    [
      [990, 342],
      [990, 347],
      [993, 352],
    ],
    0.82,
  );
  // Tapered lines where the pads of the curled fingers touch.
  crease(
    [
      [869, 441],
      [884, 432],
      [902, 430],
      [925, 425],
      [956, 422],
      [967, 425],
      [977, 438],
    ],
    2.15,
    ink,
  );
  crease(
    [
      [867, 468],
      [879, 460],
      [892, 454],
      [909, 455],
      [932, 457],
      [949, 458],
      [959, 465],
    ],
    2.16,
    ink,
  );
  crease(
    [
      [887, 489],
      [901, 489],
      [914, 491],
      [932, 492],
      [939, 497],
    ],
    2.61,
    ink,
  );
  crease(
    [
      [950, 504],
      [942, 507],
      [938, 512],
      [941, 516],
    ],
    1.61,
    ink,
  );
  crease(
    [
      [979, 456],
      [982, 468],
      [983, 477],
      [974, 484],
      [964, 492],
    ],
    2.05,
    ink,
  );
  crease(
    [
      [999, 444],
      [995, 454],
      [983, 462],
    ],
    2.28,
    ink,
  );
  crease(
    [
      [947, 471],
      [948, 476],
      [953, 481],
    ],
    1.13,
  );
  crease(
    [
      [875, 479],
      [879, 490],
      [889, 496],
    ],
    1.44,
  );
  crease(
    [
      [1009, 422],
      [1016, 428],
      [1017, 436],
    ],
    1.65,
    ink,
  );
  crease(
    [
      [934, 375],
      [944, 371],
      [948, 372],
      [954, 378],
    ],
    1.21,
  );
  mark(
    "#fee19a",
    [
      [873, 518],
      [874, 536],
      [886, 555],
    ],
    1.91,
  );
  mark(
    "#ffe1a6",
    [
      [982, 342],
      [1000, 339],
      [1015, 340],
    ],
    2.4,
  );
  mark(
    "#ffdc99",
    [
      [936, 378],
      [951, 360],
      [967, 355],
    ],
    2.2,
  );
  // Visible index nail. Its translucent free edge follows the curved fingertip.
  oval("#823d21", 1018.6, 345.65, 14.61, 8.52, -0.122);
  oval("#f7bc84", 1018.68, 345.18, 13.21, 7.53, -0.106);
  oval("#ffe0ac", 1021.6, 344.6, 10.82, 6.51, -0.12);
  oval("#f9ca95", 1018.8, 344.66, 10.65, 6.34, -0.123);
  mark(
    "#fff4d8",
    [
      [1015, 343],
      [1022, 341],
      [1029, 342],
    ],
    2.1,
  );
  crease(
    [
      [1003, 342],
      [1001, 347],
      [1005, 354],
      [1015, 356],
    ],
    0.87,
  );
  for (const [x, y, a] of [
    [968, 397, -0.29],
    [966, 435, 0.15],
    [944, 466, 0.21],
  ]) {
    const tr = (path: XY[]): XY[] =>
      path.map(([u, v]) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]);
    wash("#ffdea3", x + 2, y, 16, 14, -0.4);
    crease(
      tr([
        [-11, 8],
        [-5, 1],
        [0, -4],
        [7, -6],
      ]),
      1.03,
    );
    crease(
      tr([
        [-8, 10],
        [-5, 5],
        [1, -0.4],
        [6, -4],
      ]),
      0.89,
    );
    crease(
      tr([
        [-2, 11],
        [1, 6],
        [9, 0],
      ]),
      0.87,
    );
    crease(
      tr([
        [5, 14],
        [12, 7],
        [12, 4],
      ]),
      1.05,
    );
    mark(
      "#ffe8bf",
      tr([
        [1, -6],
        [10, -5],
        [13, 2],
      ]),
      2.29,
    );
    crease(
      tr([
        [18, 25],
        [8, 27],
        [1, 31],
        [-2, 34],
      ]),
      1.5,
      ink,
    );
    crease(
      tr([
        [22, 30],
        [12, 30],
        [2, 35],
      ]),
      0.94,
    );
    crease(
      tr([
        [-74, 11],
        [-63, 15],
        [-47, 16],
      ]),
      1.31,
    );
    mark(
      "#ffe5af",
      tr([
        [-76, 1],
        [-51, -3],
        [-27, 0],
      ]),
      1.94,
    );
  }
  for (const [x, y] of [
    [899, 493],
    [949, 363],
    [1014, 447],
    [882, 425],
    [889, 465],
    [875, 517],
    [962, 401],
    [931, 521],
  ]) {
    wash(blush + "50", x, y, 9, 8);
    mark(
      warm + "73",
      [
        [x - 9, y + 7],
        [x + 2, y + 4],
        [x + 8, y - 6],
      ],
      1.63,
    );
  }
  return print(b.sheet(), shader);
}

// A second pose follows the knuckles instead of stretching the fingertips.
// The roots stay embedded in the palm. The ink, contours and surface normals
// travel with the same sections as the finger opens.
function relaxedFinger(forms: Section[]) {
  const [id, y] = forms[0];
  const end: Record<string, XYZ[]> = {
    index: [
      [911, 408, -4],
      [949, 354, 10],
      [1002, 314, 0],
      [1033, 300, -17],
    ],
    middle: [
      [891, 426, 12],
      [967, 389, 37],
      [1028, 369, 29],
      [1065, 363, -6],
    ],
    ring: [
      [884, 452, 23],
      [962, 435, 51],
      [1016, 431, 37],
      [1053, 437, 7],
    ],
    little: [
      [881, 485, 17],
      [940, 482, 64],
      [980, 484, 53],
      [1011, 494, 23],
    ],
    thumb: [
      [958, 504, -49],
      [999, 507, -49],
      [1037, 525, -38],
      [1055, 543, -27],
    ],
  };
  const key =
    id === 894 || id === 899
      ? "index"
      : id === 874
        ? "middle"
        : id === 867
          ? y === 463
            ? "ring"
            : "little"
          : id === 941 || id === 945
            ? "thumb"
            : "";
  if (!key) return;
  const [x0, y0, z0] = forms[0];
  const targets: XYZ[] = [[x0, y0, z0], ...end[key]];
  const keys = [0, 1, 2].map((a) => targets.map((row) => row[a]));
  return (u: number) =>
    new T.Vector3(radius(keys[0], u) - 1058, 328 - radius(keys[1], u), radius(keys[2], u));
}
// A sweep with changing cross-sections. Broad knuckles flatten on top and
// narrow at the joints. The tips curve back toward the middle of the palm.
function anatomy(p: T.Object3D, skin: T.Material, forms: Section[], width = 16) {
  const n = (p.userData.compact ? 3 : 6) * (forms.length - 1);
  const m = p.userData.compact ? Math.max(10, Math.floor(width * 0.66)) : width;
  const keys = [0, 1, 2, 3, 4].map((axis) => forms.map((row) => row[axis]));
  const centre = (u: number) =>
    new T.Vector3(radius(keys[0], u) - 1058, 328 - radius(keys[1], u), radius(keys[2], u));
  const points: number[] = [],
    flat: number[] = [],
    open = relaxedFinger(forms),
    tri: number[] = [],
    uv: number[] = [];
  const curve = (s: number, e: number) => Math.sign(s) * Math.pow(Math.abs(s), e);
  let prev: T.Vector3 | undefined;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      origin = centre(u);
    const dir = centre(u + 0.001)
      .sub(centre(u - 0.001))
      .normalize();
    const normal = new T.Vector3(-dir.y, dir.x, 0).normalize();
    if (prev && prev.dot(normal) < 0) normal.negate();
    prev = normal;
    const axis = new T.Vector3().crossVectors(dir, normal);
    const s = open?.(u);
    const tangent = open
      ? open(u + 0.001)
          .sub(open(u - 0.001))
          .normalize()
      : dir;
    const side = open ? new T.Vector3(-tangent.y, tangent.x, 0).normalize() : normal;
    const front = new T.Vector3().crossVectors(tangent, side);
    const w = clamp(radius(keys[3], u), 0.045, 128),
      d = clamp(radius(keys[4], u), 0.045, 128);
    for (let j = 0; j < m; j++) {
      const a = (turn * j) / m;
      const pt = origin
        .clone()
        .addScaledVector(normal, w * curve(Math.cos(a), 0.89))
        .addScaledVector(axis, d * curve(Math.sin(a), 0.84));
      const k = i * m + j,
        l = i * m + ((j + 1) % m);
      points.push(...pt.toArray());
      if (s) {
        const p2 = s
          .clone()
          .addScaledVector(side, w * curve(Math.cos(a), 0.89))
          .addScaledVector(front, d * curve(Math.sin(a), 0.84));
        flat.push(...p2.toArray());
      }
      uv.push(0.5 + (pt.x + 1058 - umid) / extent, 0.5 + (pt.y - 328 + vmid) / extent);
      if (i) tri.push(k - m, l - m, k, l - m, l, k);
    }
  }
  const geo = geometry(points, tri, undefined, uv);
  gripSurface(geo, n, m);
  const target = open ? geometry(flat, tri) : geo;
  const shift = new Float32Array(points.length);
  if (open) for (let k = 0; k < points.length; k++) shift[k] = flat[k] - points[k];
  // A counted finger has its own channel so that the other three can curl.
  const isolation = new Float32Array(points.length / 3);
  const first = forms[0][0];
  isolation.fill(
    first === 894 || first === 899
      ? 1
      : first === 874
        ? 2
        : first === 867
          ? forms[0][1] === 463
            ? 3
            : 4
          : first === 941 || first === 945
            ? 5
            : 0,
  );
  geo.setAttribute("channel", new T.BufferAttribute(isolation, 1));
  geo.setAttribute("unroll", new T.BufferAttribute(shift, 3));
  geo.setAttribute("openNormal", target.getAttribute("normal").clone());
  if (open) target.dispose();
  p.add(new T.Mesh(geo, skin));
}
const handVertex =
  `
  attribute vec3 unroll;
  attribute vec3 openNormal;
  uniform float release,handling;
  attribute float channel;
  uniform vec2 countPose;
  float straighten(){
    return max(max(release,smoothstep(.011,.427,handling)*.907),channel==1.0?countPose.x:channel==2.0?countPose.y:0.);
  }
` + jointShader;
function outlineHand(pose: T.Group, skin: T.ShaderMaterial) {
  const contour = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      release: skin.uniforms.release,
      countPose: skin.uniforms.countPose,
      handling: skin.uniforms.handling,
      bones: skin.uniforms.bones,
    },
    vertexShader:
      handVertex +
      `void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(skinPoint()+surface()*.0062,1.); }`,
    fragmentShader: `void main(){gl_FragColor=vec4(.121,.063,.043,1.);}`,
  });
  for (const segment of pose.children.slice()) {
    if (segment instanceof T.Mesh && segment.material === skin)
      pose.add(new T.Mesh(segment.geometry.clone(), contour));
  }
}
export function hands(arm: T.Object3D, fist: T.Object3D) {
  const wrist = group(arm, 0, 0.026, 0.067);
  const pose = group(wrist, 0.654, 1.274, 0.212);
  pose.scale.setScalar(0.00481);
  const metal = coin(pose);
  metal.rotation.set(0.02, -0.1, -0.069);
  const first = weatheredSkin();
  const second = first.clone();
  second.uniforms.pigment = first.uniforms.pigment;
  const dominant = phalanges(false),
    otherHand = phalanges(true);
  for (const skin of [first, second]) {
    skin.uniforms.release = { value: 0 };
    skin.uniforms.handling = { value: 0 };
    skin.uniforms.bones = { value: (skin === first ? dominant : otherHand).frame };
    skin.uniforms.countPose = { value: new T.Vector2() };
    skin.vertexShader =
      handVertex +
      skin.vertexShader
        .replace("normalMatrix*normal", "normalMatrix*surface()")
        .replace("vec4(position,1.0)", "vec4(skinPoint(),1.0)");
  }
  const grasp: ShapeHand = (side, amount, opening = 0, g = "palm", offset, shaping) => {
    const skin = side < 0 ? first : second;
    skin.uniforms.handling.value = amount;
    if (amount > 0.001 && offset) (side < 0 ? dominant : otherHand).build(g, opening, offset, shaping);
  };
  const spreadHands = (right: number, other: number, one = 0, two = 0) => {
    first.uniforms.countPose.value.set(one, two);
    first.uniforms.release.value = clamp(right);
    second.uniforms.release.value = clamp(other);
  };
  // Keep the pad, ink contour and nail on the same joint. A pivot lives in
  // the coordinates of the drawing, not at the centre of the coin.
  const thumb = group(pose, -98, -163, -43);
  const pad = group(thumb, 98, 163, 43);
  const finger = group(pose, -138, -80, -14);
  const tip = group(finger, 138, 80, 14);
  // Both hands share the same knuckles, creases and tendons.
  const palm = group(fist, -0.155, -0.643, -0.172);
  const left = group(palm, 0.744, 1.244, 0.234);
  left.scale.setScalar(0.00478);
  // Separate the two pads of the free hand. The beard can now pass
  // between them while the other fingers stay curled against the palm.
  const knuckle = group(left, -150, -79, -16),
    forefinger = group(knuckle, 150, 79, 16);
  const thenar = group(left, -106, -162, -52),
    pinch = group(thenar, 106, 162, 52);
  fist.scale.x = -1;
  for (const node of [left, pose]) {
    const skin = node === pose ? first : second;
    anatomy(
      node,
      skin,
      [
        // The turning wrist tapers to a rounded joint inside the cuff.
        // Only the raised forearm is exposed below its sleeve.
        ...(node === pose
          ? ([
              [851, 676, -50, 1, 1],
              [857, 663, -50, 35, 29],
              [865, 651, -51, 47, 42],
              [872, 639, -52, 49, 41],
            ] as Section[])
          : ([
              [881, 634, -50, 1, 1],
              [886, 627, -49, 27, 24],
              [890, 620, -48, 39, 35],
            ] as Section[])),
        [894, 611, -47, 48, 41],
        [911, 583, -42, 46, 37],
        [925, 562, -40, 49, 41],
        [932, 542, -40, 61, 44],
        [938, 516, -38, 71, 48],
        [941, 491, -38, 73, 53],
        [941, 467, -37, 74, 51],
        [935, 438, -36, 65, 41],
        [932, 417, -37, 42, 26],
        [936, 409, -38, 3, 2],
      ],
      32,
    );
    if (node === pose) {
      // Thumb passing behind the bottom edge.
      anatomy(
        pad,
        skin,
        [
          [945, 523, -46, 8, 7],
          [964, 495, -44, 27, 22],
          [986, 478, -42, 31, 28],
          [1001, 466, -42, 25, 24],
          [1015, 449, -38, 18, 19],
          [1031, 432, -29, 19, 20],
          [1044, 417, -25, 19, 19],
          [1055, 403, -23, 18, 18],
          [1061, 391, -22, 14, 14],
          [1062, 386, -21, 8, 9],
          [1062, 381, -20, 0.2, 0.3],
        ],
        22,
      );
      // Index crossing the gold; the other fingers lie against each other.
      anatomy(
        tip,
        skin,
        [
          [894, 446, -23, 1, 2],
          [904, 422, -19, 21, 22],
          [921, 404, -13, 19, 23],
          [938, 380, -3, 16, 18],
          [955, 362, 7, 17, 17],
          [977, 354, 15, 15, 16],
          [990, 351, 20, 16.9, 16.7],
          [1005, 350, 23, 17, 15.8],
          [1017, 350, 24, 16, 15],
          [1027, 349, 24, 14, 13],
          [1034, 347, 22, 9, 8],
          [1037, 346, 21, 1, 1],
        ],
        24,
      );
    } else {
      // The other index curls loosely over the palm, the thumb rests on its side.
      anatomy(
        forefinger,
        skin,
        [
          [899, 423, -19, 2, 2],
          [912, 402, -16, 21, 22],
          [924, 391, -7, 22, 22],
          [946, 381, 1, 19, 21],
          [977, 375, 5, 21, 20],
          [995, 381, 1, 18, 19],
          [1011, 405, -9, 16, 19],
          [1010, 420, -24, 14, 16],
          [997, 433, -36, 11, 13],
          [986, 433, -42, 1, 1],
        ],
        20,
      );
      anatomy(
        pinch,
        skin,
        [
          [941, 532, -54, 5, 4],
          [979, 490, -53, 31, 31],
          [1008, 465, -41, 24, 24],
          [1023, 435, -22, 21, 22],
          [1021, 411, -8, 19, 20],
          [1012, 396, 4, 16, 17],
          [1002, 390, 8, 2, 2],
        ],
        21,
      );
    }
    anatomy(
      node,
      skin,
      [
        [874, 441, -13, 1, 1],
        [891, 428, 3, 21, 21],
        [910, 421, 14, 20, 20],
        [941, 412, 21, 19, 20],
        [962, 405, 28, 21, 19],
        [975, 407, 28, 18, 17],
        [989, 426, 21, 17, 17],
        [997, 444, 14, 16, 16],
        [990, 456, 4, 14, 14],
        [979, 465, -4, 9, 11],
        [970, 470, -8, 2, 2],
      ],
      20,
    );
    anatomy(
      node,
      skin,
      [
        [867, 463, -6, 2, 1],
        [883, 452, 10, 21, 18],
        [905, 448, 27, 19, 20],
        [932, 444, 38, 18, 19],
        [953, 442, 41, 20, 18],
        [968, 447, 39, 19, 18],
        [976, 460, 34, 16, 16],
        [981, 475, 29, 15, 17],
        [974, 487, 18, 14, 15],
        [961, 498, 8, 12, 13],
        [954, 503, 2, 3, 3],
      ],
      20,
    );
    anatomy(
      node,
      skin,
      [
        [867, 502, -9, 3, 2],
        [877, 485, 3, 16, 15],
        [891, 474, 27, 19, 20],
        [911, 471, 44, 17.4, 18],
        [931, 473, 53, 18, 17],
        [946, 474, 54, 17, 16],
        [953, 487, 49, 15, 15],
        [956, 498, 40, 13, 14],
        [950, 507, 30, 12, 13],
        [940, 515, 20, 10, 11],
        [933, 517, 16, 2, 2],
      ],
      20,
    );
    outlineHand(node, skin);
  }
  for (const part of [tip, pad]) outlineHand(part, first);
  for (const part of [forefinger, pinch]) outlineHand(part, second);
  return { grasp, spreadHands, wrist, pose, metal, thumb, finger, palm, left, knuckle, thenar };
}
