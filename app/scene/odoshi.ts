import * as T from "three";
import { group, turn, geometry, vec, type XYZ } from "./form";
import { paper, series } from "./brush";
import { smith } from "./engraving";

// Braided silk ties (odoshi). The glint runs across the individual twisted
// bundles. Suppress the finer threads before they can shimmer in long shots.
const shader = `
  varying vec2 braid;
  varying vec3 norm,fiber;
  uniform vec4 bounce;
  ${paper}
  void main(){
    vec3 n=normalize(norm);
    vec3 silk=normalize(fiber);
    float key=dot(n,normalize(vec3(-.57,.79,.53)));
    float twist=braid.x;
    float width=fwidth(twist);
    float sharp=1.-smoothstep(.24,.59,width);
    float thread=twist*4.+.09*sin(12.56637*braid.y);
    float fine=cos(6.2831853*thread)*(1.-smoothstep(.2,.48,fwidth(thread)));
    float raised=.5+.5*cos(6.2831853*twist)*sharp;
    float seam=abs(fract(twist+.5)-.5);
    float soften=clamp(width*.42,.019,.19);
    float groove=smoothstep(.399-soften,.474+soften,seam)*sharp;
    vec3 c=mix(vec3(.42,.045,.021),vec3(.96,.233,.083),smoothstep(-.48,.69,key));
    c*=.79+.27*raised+.066*fine;
    vec3 halfLight=normalize(vec3(-.39,.51,.79));
    float shine=1.-smoothstep(.035,.38,abs(dot(silk,halfLight)));
    shine*=smoothstep(.32,.89,dot(n,halfLight))*(.36+.64*raised);
    c+=vec3(.184,.193,.137)*shine;
    float rim=max(.0,dot(n,normalize(vec3(-.85,bounce.w,.06))));
    c+=vec3(.96,.35,.086)*rim*rim*bounce.x;
    c=mix(c,vec3(.216,.031,.018),groove*.87);
    c=mix(vec3(.147,.028,.02),c,smoothstep(.065,.361,n.z));
    gl_FragColor=vec4(clamp(c+grain()*.058,.0,1.),1.);
  }`;
export function silk() {
  const mat = new T.ShaderMaterial({
    uniforms: { bounce: { value: new T.Vector4() } },
    vertexShader: `
    attribute vec3 filament;
    varying vec2 braid;
    varying vec3 norm,fiber;
    void main(){
      braid=uv;
      norm=normalMatrix*normal;
      fiber=mat3(modelViewMatrix)*filament;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: shader,
  });
  const cord = (p: T.Object3D, line: XYZ[], r = 0.046, twist = 1) => {
    const rope = new T.CatmullRomCurve3(line.map(vec));
    const length = rope.getLength(),
      turns = length / (r * 1.86);
    const n = Math.max(line.length * 2, Math.ceil(turns * (p.userData.compact ? 3.5 : 6.4)));
    const m = p.userData.compact ? 8 : 12;
    const points: number[] = [],
      tri: number[] = [],
      fibers: number[] = [],
      uv: number[] = [];
    const frame = rope.computeFrenetFrames(n, false);
    for (let i = 0; i <= n; i++) {
      const origin = rope.getPointAt(i / n);
      for (let j = 0; j <= m; j++) {
        const a = (turn * j) / m;
        const t = (turns * i) / n + (twist * j * 3) / m;
        const d = r * (0.976 + 0.086 * Math.cos(t * turn));
        // Tangent to a helix of constant t, transported in the rope's frame.
        const slope = (twist * d * turn * turns) / (3 * length);
        const fiber = frame.tangents[i]
          .clone()
          .addScaledVector(frame.normals[i], slope * Math.sin(a))
          .addScaledVector(frame.binormals[i], -slope * Math.cos(a));
        fibers.push(...fiber.toArray());
        const pt = origin
          .clone()
          .addScaledVector(frame.normals[i], d * Math.cos(a))
          .addScaledVector(frame.binormals[i], d * Math.sin(a));
        const k = i * (m + 1) + j;
        points.push(...pt.toArray());
        uv.push(t, j / m);
        if (i && j) tri.push(k - m - 2, k - m - 1, k - 1, k - m - 1, k, k - 1);
      }
    }
    const geo = geometry(points, tri, undefined, uv);
    geo.setAttribute("filament", new T.Float32BufferAttribute(fibers, 3));
    // The two edges of the UV seam belong to the same curved surface.
    const normals = geo.getAttribute("normal");
    const a = new T.Vector3(),
      b = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const k = i * (m + 1);
      a.fromBufferAttribute(normals, k)
        .add(b.fromBufferAttribute(normals, k + m))
        .normalize();
      normals.setXYZ(k, a.x, a.y, a.z);
      normals.setXYZ(k + m, a.x, a.y, a.z);
    }
    p.add(new T.Mesh(geo, mat));
  };
  function fringe(p: T.Object3D, x: number, y: number, z: number, tilt: number) {
    const knot = group(p, x, y, z);
    knot.rotation.z = tilt;
    const R = series(281);
    const n = p.userData.compact ? 11 : 21;
    const { strand, ball } = smith;
    const deep = "=#4f100c";
    strand(
      knot,
      deep,
      [
        [0, 0.047, -0.01],
        [0, -0.116, 0],
        [0.01, -0.302, 0.023],
        [0.017, -0.422, 0.038],
      ],
      [0.053, 0.091, 0.153, 0.163],
      0.59,
      9,
      12,
    );
    for (let j = 0; j < n; j++) {
      const u = (j / (n - 1)) * 2 - 1;
      const side = Math.sqrt(1 - u * u) * 0.063;
      const end = -0.395 - R() * 0.075 + 0.027 * u * u;
      const hair: XYZ[] = [
        [u * 0.037, 0.016, 0.009 + side * 0.54],
        [u * 0.073, -0.073, 0.003 + side * 0.83],
        [u * 0.122, -0.206, 0.009 + side * 1.19],
        [u * 0.14 + 0.011, -0.315, 0.026 + side * 1.3],
        [u * 0.167 + 0.012 + R() * 0.017, end, 0.026 + side * 1.52],
      ];
      strand(knot, deep, hair, [0.011, 0.019, 0.023, 0.024, 0.016], 0.78, 7, 5);
      const c = ["#a61c10", "#de451c", "#b5240d", "#bf2310", "#eb4318"][j % 5];
      strand(
        knot,
        c,
        hair.map(([x, y, z]) => [x, y, z + 0.016]),
        [0.006, 0.012, 0.018, 0.019, 0.006],
        0.81,
        8,
        6,
      );
      if (!p.userData.compact && j % 3 !== 0)
        strand(
          knot,
          "=#ef6733",
          hair.map(([x, y, z]) => [x - 0.005, y + 0.019, z + 0.029]),
          [0, 0.0036, 0.003, 0.0014, 0],
          0.57,
          6,
          4,
        );
    }
    ball(knot, "#a2210e", 0, 0.032, 0, 0.074, 0.092, 0.068);
    for (let k = 0; k < 3; k++) {
      const y = 0.047 - k * 0.025;
      strand(
        knot,
        k === 1 ? "+#f5ba66" : k === 0 ? "#ed5421" : "#b72511",
        [
          [-0.072, y, 0.002],
          [-0.045, y + 0.01, 0.055],
          [0, y + 0.004, 0.068],
          [0.053, y - 0.011, 0.049],
          [0.071, y - 0.026, 0],
        ],
        0.018,
        1,
        7,
        7,
      );
    }
    return knot;
  }
  function bow(p: T.Object3D, s: number) {
    const near = s > 0;
    const knot = group(p, near ? 0.937 : -1.099, near ? -1.382 : -1.637, near ? 0.904 : 0.69);
    knot.rotation.z = near ? 0.185 : -0.09;
    knot.scale.setScalar(near ? 1.048 : 0.852);
    // Upper strap and a pair of silk loops. The ends sit in front of the loops.
    cord(
      knot,
      [
        [0, 0, 0.036],
        [s * 0.077, 0.213, 0.04],
        [s * 0.273, 0.317, 0.011],
        [s * 0.392, 0.339, -0.102],
        [s * 0.453, 0.327, -0.276],
      ],
      0.054,
    );
    cord(
      knot,
      [
        [s * 0.069, 0.042, 0.063],
        [s * 0.2, 0.184, 0.073],
        [s * 0.288, 0.265, 0.022],
        [s * 0.339, 0.345, -0.062],
      ],
      0.039,
      -1,
    );
    for (const d of [-1, 1]) {
      const line: XYZ[] = [
        [d * 0.009, 0.019, 0.133],
        [d * 0.151, 0.092, 0.096],
        [d * 0.289, 0.063, 0.071],
        [d * 0.386, -0.052, 0.086],
        [d * 0.343, -0.123, 0.086],
        [d * 0.217, -0.112, 0.119],
        [d * 0.058, 0.021, 0.154],
      ];
      if (s === d) {
        for (const [i, pt] of line.entries()) {
          pt[0] *= 1.09;
          pt[1] -= 0.11 * Math.sin((i / 6) * Math.PI);
        }
      }
      cord(knot, line, 0.045, d);
      const x = d * 0.159 - s * 0.052;
      const y = d === s ? -0.466 : -0.356;
      cord(
        knot,
        [
          [d * 0.016, -0.024, 0.147],
          [d * 0.065 - s * 0.033, -0.131, 0.16],
          [x * 0.86, y * 0.758, 0.174],
          [x, y, 0.156],
        ],
        0.052,
        d,
      );
    }
    cord(
      knot,
      [
        [-0.067, 0.041, 0.132],
        [-0.035, 0.089, 0.196],
        [0.033, 0.056, 0.214],
        [0.035, -0.038, 0.218],
        [-0.007, -0.082, 0.159],
      ],
      0.046,
    );
    cord(
      knot,
      [
        [0.073, -0.008, 0.147],
        [0.012, -0.01, 0.209],
        [-0.046, -0.057, 0.196],
        [-0.07, -0.069, 0.125],
      ],
      0.043,
      -1,
    );
    const l = fringe(knot, -0.159 - s * 0.052, s < 0 ? -0.466 : -0.356, 0.16, -0.291);
    const r = fringe(knot, 0.159 - s * 0.052, s > 0 ? -0.466 : -0.356, 0.16, 0.135);
    return [l, r];
  }
  return { cord, bow };
}
