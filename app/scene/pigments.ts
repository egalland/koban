import * as T from "three";
import { Brush, print, type XY } from "./brush";
import { turn } from "./form";

// Wear is painted in the local coordinates of a plate or piece of cloth.
// Highlights and shadows still follow the convex surfaces as the wearer moves.
function finish(b: Brush, metal = 0) {
  const mat = print(
    b.sheet(),
    `
  void main(){
    vec3 n=normalize(normalView);
    if(n.z<0.) n*=-1.;
    vec3 c=texture2D(pigment,st).rgb;
    float light=dot(n,normalize(vec3(-.5,.71,.65)));
    float sky=dot(n,normalize(vec3(.8,.46,.61)));
    float glint=dot(n,normalize(vec3(-.38,.49,.79)));
    float level=.59+.283*smoothstep(-.25,.44,light)+.125*smoothstep(.42,.82,light);
    level+=.067*smoothstep(.74,.87,sky);
    c*=level+.034;
    c+=vec3(.039,.032,.03)*smoothstep(.76,.97,glint);
    c+=vec3(.68,.77,.93)*${metal.toFixed(2)}*smoothstep(.927,.958,glint)*.089;
    c+=vec3(.7,.57,.45)*${metal.toFixed(2)}*smoothstep(.975,.983,sky)*.073;
    c=mix(vec3(.081,.052,.045),c,smoothstep(.02,.23,n.z));
    gl_FragColor=vec4(clamp(sidelight(c,n)+grain()*.077,.0,1.),1.);
  }`,
  );
  mat.side = T.DoubleSide;
  return mat;
}
function flecks(b: Brush, n: number, bias = 0) {
  const R = b.rand;
  for (let i = 0; i < n; i++) {
    const x = R() - 0.5,
      y = R() - 0.5,
      a = bias + (R() - 0.5) * 0.24;
    b.dot(R() > 0.52 ? "#fff0c52d" : "#160b1677", x, y, 0.0009 + 0.009 * R(), 0.00046 + 0.0027 * R(), a);
  }
}
export function lamellar() {
  const b = new Brush(1024, 1, "#151318"),
    R = b.rand;
  const n = 16,
    size = 1 / n;
  for (let j = 0; j < n; j++) {
    const x = -0.5 + (j + 0.5) / n;
    const shade = ["#2a303f", "#31384a", "#282d3e", "#33394a", "#303446", "#36394c"][Math.floor(R() * 6)];
    const stroke = (color: string, l: number, w: number, y0 = 0.412, y1 = -0.467) => {
      const u = x + l * size,
        v = x + (l + R() * 0.112 - 0.04) * size;
      b.pen(
        color,
        [
          [u, y0],
          [v, y0 * 0.47 + y1 * 0.53],
          [u, y1],
        ],
        [w * 0.73, w, w * 0.95],
        0.031,
      );
    };
    const offset = 0.035 * R();
    stroke(shade, 0, size * 0.94, 0.476);
    stroke("#141521cc", 0.379, 0.016);
    stroke("#17131aaf", -0.27, 0.009);
    stroke("#656776", -0.394, 0.0048, 0.457 - offset);
    stroke("#a9a591", -0.415, 0.0016, 0.481 - offset, -0.26);
    stroke("#161420", -0.488, 0.005, 0.5, -0.5);
    stroke("#030307", 0.488, 0.0026, 0.5, -0.5);
    stroke("#6c75865e", -0.129, 0.016, 0.371 - offset);
    for (let i = 0; i < 38; i++) {
      const u = x + size * (R() - 0.5) * 0.88,
        v = R() - 0.5;
      const t = R() * 0.25 + 0.03;
      b.pen(
        R() > 0.47 ? "#ddd6b146" : "#11101873",
        [
          [u, v],
          [u + 0.001, v - t * 0.3],
          [u + (R() - 0.4) * 0.006, v - t],
        ],
        0.0006 + R() * 0.0027,
      );
    }
    for (let i = 0; i < 3; i++) {
      const v = R() - 0.5,
        u = x + R() * 0.019;
      b.pen(
        "#fff6e395",
        [
          [u, v],
          [u - 0.008, v - 0.055],
          [u - 0.019, v - 0.112],
        ],
        0.0022 * R(),
      );
    }
    b.wash("#13121bd9", x, 0.402, size * 0.7, 0.29);
    b.wash("#f4ca7a55", x, -0.471, size * 0.32, 0.055);
  }
  b.pen(
    "#0c0911e4",
    [
      [-0.51, 0.449],
      [0, 0.44],
      [0.51, 0.448],
    ],
    [0.17, 0.145, 0.16],
  );
  b.pen(
    "#0a0a11d4",
    [
      [-0.51, -0.47],
      [0, -0.469],
      [0.51, -0.47],
    ],
    [0.083, 0.112, 0.093],
  );
  b.wash("#dbecff21", -0.178, -0.156, 0.098, 0.984, 0.01);
  b.wash("#000009b4", 0.406, -0.29, 0.226, 1.63);
  b.wash("#ffe89e3a", -0.347, -0.479, 0.063, 0.151, -0.429);
  flecks(b, 1290, 1.23);
  return finish(b, 1);
}

export function lacque() {
  const b = new Brush(768, 1, "#211e20"),
    R = b.rand;
  b.wash("#756960", -0.176, 0.115, 0.543, 0.821, -0.14);
  b.wash("#0b0c15", 0.314, -0.203, 0.36, 0.95);
  b.wash("#131318", -0.236, -0.253, 0.461, 0.641);
  for (let i = 0; i < 216; i++) {
    const x = R() - 0.5,
      y = R() - 0.5;
    b.pen(
      R() > 0.45 ? "#ffedc434" : "#0b0b13a3",
      [
        [x, y],
        [x - 0.027, y - 0.096],
        [x - 0.038, y - 0.14],
      ],
      R() * 0.0031,
    );
  }
  b.pen(
    "#e1cfa443",
    [
      [-0.56, 0.375],
      [-0.313, 0.345],
      [-0.147, 0.396],
      [0.38, 0.331],
    ],
    0.045,
  );
  b.pen(
    "#fff5db52",
    [
      [-0.43, 0.418],
      [-0.33, 0.391],
      [-0.223, 0.422],
    ],
    0.014,
  );
  flecks(b, 1604, 0.07);
  return finish(b, 0.91);
}

function bloom(b: Brush, x: number, y: number, r: number, a: number, ink: string) {
  const pos = (u: number, v: number, t = a): XY => [
    x + (u * Math.cos(t) - v * Math.sin(t)) * r,
    y + (v * Math.cos(t) + u * Math.sin(t)) * r * 3.1,
  ];
  for (let i = 0; i < 8; i++) {
    const t = a + (turn * i) / 8;
    b.pen(
      ink,
      [pos(0.135, 0, t), pos(0.523, -0.053, t), pos(0.878, 0.018, t), pos(1, 0, t)],
      [r * 0.09, r * 0.245, r * 0.224, 0.0001],
    );
    b.pen("#7b322285", [pos(0.337, 0, t), pos(0.69, -0.027, t), pos(0.931, 0, t)], r * 0.04);
  }
  b.dot(ink, x, y, r * 0.16, r * 0.496);
}
export function brocade() {
  const b = new Brush(768, 1, "#ab3520"),
    R = b.rand;
  b.wash("#dd5129", -0.24, 0.02, 0.341, 0.67, -0.23);
  b.wash("#802111", 0.267, 0.32, 0.44, 0.49);
  b.wash("#ec5529", 0.324, -0.438, 0.586, 0.369);
  for (let i = 0; i < 30; i++) {
    const x = R() - 0.5;
    b.pen(
      R() > 0.5 ? "#fff1c626" : "#370d0c55",
      [
        [x - 0.314, 0.5],
        [x - 0.016, -0.038],
        [x + 0.318, -0.538],
      ],
      [0.001, 0.011 * R(), 0],
      0.89,
    );
  }
  for (let i = -1; i < 5; i++) {
    const x = -0.442 + i * 0.308,
      y = i % 2 ? 0.054 : -0.174;
    bloom(b, x, y, 0.069, R(), "#ffca6cde");
    bloom(b, x + 0.071, y + 0.123, 0.031, R(), "#f3b456db");
    b.pen(
      "#ffdc857f",
      [
        [x + 0.06, y - 0.069],
        [x + 0.122, y - 0.01],
        [x + 0.167, y + 0.212],
        [x + 0.228, y + 0.227],
      ],
      0.0057,
    );
    b.pen(
      "#f7cd75a4",
      [
        [x + 0.147, y + 0.106],
        [x + 0.145, y + 0.229],
        [x + 0.113, y + 0.287],
      ],
      0.019,
    );
    b.pen(
      "#fed383a8",
      [
        [x + 0.167, y + 0.179],
        [x + 0.198, y + 0.167],
        [x + 0.218, y + 0.101],
      ],
      0.016,
    );
  }
  for (const s of [-1, 1]) {
    b.pen(
      "#421915ba",
      [
        [-0.51, s * 0.49],
        [-0.14, s * 0.437],
        [0.27, s * 0.441],
        [0.51, s * 0.48],
      ],
      [0.18, 0.13, 0.087, 0.15],
    );
    b.pen(
      "#f8c2767f",
      [
        [-0.55, s * 0.364],
        [-0.14, s * 0.342],
        [0.22, s * 0.384],
        [0.52, s * 0.356],
      ],
      0.012,
    );
  }
  flecks(b, 2732, 0.19);
  return finish(b, 0.036);
}
export function crepe() {
  const b = new Brush(640, 1, "#20202b"),
    R = b.rand;
  for (let j = 0; j < 20; j++) {
    const x = R() - 0.5;
    b.pen(
      "#070812a8",
      [
        [x, 0.51],
        [x + 0.04, 0.07],
        [x - 0.03, -0.52],
      ],
      [0.01, 0.094 * R(), 0.004],
    );
    b.pen(
      "#c2b9a94f",
      [
        [x + 0.01, 0.468],
        [x + 0.07, 0.04],
        [x - 0.09, -0.519],
      ],
      [0.0, 0.019 * R(), 0.006],
    );
  }
  for (let i = 0; i < 210; i++) {
    const x = R() - 0.5,
      y = R() - 0.5;
    b.pen(
      R() > 0.5 ? "#fbeac639" : "#070917aa",
      [
        [x, y],
        [x + 0.016, y - 0.078],
        [x - 0.003, y - 0.217],
      ],
      R() * 0.006,
    );
  }
  flecks(b, 2416, 1.75);
  return finish(b);
}

export function throat() {
  const b = new Brush(640, 1, "#b56436"),
    R = b.rand;
  b.wash("#fabe7b", 0.26, 0.213, 0.23, 0.661, 0.26);
  b.wash("#592914", -0.151, 0.229, 0.568, 0.646);
  for (let j = 0; j < 179; j++) {
    const x = R() - 0.5,
      y = R() - 0.5;
    b.pen(
      R() > 0.4 ? "#55261478" : "#ffdc9246",
      [
        [x, y],
        [x - 0.036, y - 0.128],
        [x - 0.065, y - 0.202],
      ],
      0.001 + R() * 0.0049,
    );
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.302 - i * 0.132;
    const line: XY[] = [
      [0.328, y],
      [0.2, y - 0.089],
      [0.14, y - 0.164],
      [0.036, y - 0.262],
    ];
    b.pen("#5d2716", line, i % 2 ? 0.006 : 0.012);
    b.pen(
      "#ffefb590",
      line.map(([x, v]) => [x, v - 0.017]),
      0.0051,
    );
  }
  return finish(b);
}
