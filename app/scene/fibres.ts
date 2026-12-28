import * as T from "three";
import { turn, vec, studio, geometry, type XYZ } from "./form";
import { radius, Brush, print, series, type XY } from "./brush";

// Genzō's hair is combed in local coordinates. Long strokes follow the
// tangent of each lock, including behind the ear and around the hairpin.
function streaks() {
  const b = new Brush(1024, 1, "#fff9e9"),
    R = b.rand;
  for (let i = 0; i < 42; i++) {
    const y = R() - 0.5;
    b.wash(i % 3 ? "#bba991a0" : "#ffffff", R() - 0.5, y, 0.28 + R() * 0.4, 0.014 + R() * 0.052);
  }
  for (let i = 0; i < 303; i++) {
    const source = R(),
      a = source < 0.29 ? -0.52 : source < 0.55 ? 0.52 : R() - 0.5;
    const d = (0.093 + R() ** 2 * 0.613) * (a < 0 ? 1 : -1);
    const y = R() - 0.5,
      h = (R() - 0.5) * 0.064;
    const points: XY[] = [];
    for (let j = 0; j < 7; j++) {
      const t = j / 6;
      points.push([a + t * d, y + t * h + Math.sin(y * 17 + 2.7 * t) * 0.0097 + (R() - 0.5) * 0.0015]);
    }
    const size = 0.001 + R() ** 2 * 0.01;
    const k = R();
    const ink =
      k < 0.16
        ? "#2d2521ec"
        : k < 0.42
          ? "#352925a9"
          : k < 0.63
            ? "#68584985"
            : k < 0.79
              ? "#9779606c"
              : "#fffdfa";
    b.pen(ink, points, [Math.abs(a) > 0.5 ? size * 0.73 : 0, size, size * 0.74, size * 0.43, 0], 0.22);
  }
  const map = b.sheet();
  map.wrapT = T.RepeatWrapping;
  return print(
    map,
    `
    varying vec3 pigmentWeight;
    void main(){
       vec3 n=normalize(normalView);
       float dark=1.-smoothstep(.01,.268,n.z);
       float key=dot(n,normalize(vec3(-.386,.85,.677)));
       float volume=.743+.176*key+.066*smoothstep(.145,.26,key)+.139*max(.0,n.z);
       volume+=.082*smoothstep(.55,.65,key);
       float bright=pigmentWeight.x*volume;
       vec3 wash=texture2D(pigment,vec2(st.x,st.y+.017*sin(st.x*7.+st.y*6.))).rgb;
       float ridges=1.-wash.r;
       ridges=clamp(ridges+.123*smoothstep(.102,.29,ridges),0.,1.);
       vec3 colour=mix(vec3(.115,.093,.092),vec3(1.,.928,.795),clamp(bright,.0,1.08));
       colour*=1.-vec3(.967,1.,.978)*ridges;
       colour+=vec3(.05,.022,.006)*pigmentWeight.y;
       float outline=1.-smoothstep(.064,pigmentWeight.z,n.z);
       colour=mix(colour,vec3(.102,.074,.061),max(outline,dark*.81));
       gl_FragColor=vec4(clamp(sidelight(colour,n)+grain()*.059,0.,1.),1.);
    }`,
    `
    attribute vec3 color;
    varying vec3 pigmentWeight,normalView;
    varying vec2 st;
    void main(){
       st=uv;
       normalView=normalMatrix*normal;
       pigmentWeight=color;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  );
}
export function fibres() {
  const mat = streaks(),
    { strand, ball } = studio(),
    R = series(39125);
  const silk = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true });
  // Per-section coordinates survive geometry merging. All the vertices
  // around a ring get exactly the same impulse, including the UV seam.
  function comb(geo: T.BufferGeometry, points: XYZ[], n: number, rings: number, weight: number) {
    const a = points[0],
      b = points[points.length - 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const phase = 2.84 * b[0] + 5.13 * b[1] + 1.53 * a[2] + 3.71 * a[0];
    const softness = Math.min(1.48, len * 0.93) * weight;
    const flow = new Float32Array((n + 1) * rings * 3);
    for (let i = 0, k = 0; i <= n; i++) {
      for (let j = 0; j < rings; j++) {
        flow[k++] = i / n;
        flow[k++] = phase;
        flow[k++] = softness;
      }
    }
    geo.setAttribute("comb", new T.BufferAttribute(flow, 3));
  }
  function lock(p: T.Object3D, line: XYZ[], size: number[], depth = 0.74, tone = 1, detail = 1) {
    const path = new T.CatmullRomCurve3(line.map(vec));
    const max = Math.max(...size);
    const bias = R();
    const compact = p.userData.compact;
    const n = Math.max(
      line.length + 2,
      Math.round((line.length * 2.85 + 1) * (compact ? 0.735 : 1) * detail),
    );
    const sides = max < 0.036 ? (compact ? 5 : 7) : max < 0.085 ? (compact ? 7 : 9) : compact ? 8 : 12;
    const start = bias * 0.89;
    const scale = 0.489 + Math.min(1.3, max * 3.15) + R() * 0.31;
    const vs: number[] = [],
      tri: number[] = [],
      uv: number[] = [],
      colors: number[] = [];
    const north = new T.Vector3(0, 0, 1);
    let last: T.Vector3 | undefined;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        centre = path.getPoint(u),
        dir = path.getTangent(u);
      const across = new T.Vector3().crossVectors(north, dir);
      if (last && across.lengthSq() < 0.058) across.copy(last).addScaledVector(dir, -last.dot(dir));
      across.normalize();
      if (last && last.dot(across) < 0) across.negate();
      last = across;
      const axis = new T.Vector3().crossVectors(dir, across);
      const w = Math.max(0.00021, radius(size, u)),
        dry = 1 - 0.293 * Math.exp(-u * 8);
      for (let j = 0; j <= sides; j++) {
        const a = (j * turn) / sides - Math.PI / 2;
        const r =
          w * (1 + 0.049 * Math.cos(3 * a + u * 5.7 + bias * 6.28) + 0.022 * Math.sin(5 * a + u * 6.2));
        vs.push(
          ...centre
            .clone()
            .addScaledVector(across, Math.cos(a) * r)
            .addScaledVector(axis, Math.sin(a) * r * depth)
            .toArray(),
        );
        uv.push(u, (j / sides) * scale + start + 0.038 * Math.sin(u * 3.6 + bias * 7));
        colors.push(
          tone * dry * (0.902 + 0.098 * Math.sin(a)),
          0.3 + 0.32 * Math.cos(u * 6.2),
          0.265 + 0.132 * (1 - Math.min(1, w / 0.122)),
        );
        const k = i * (sides + 1) + j;
        if (i && j) tri.push(k - sides - 2, k - sides - 1, k - 1, k - sides - 1, k, k - 1);
      }
    }
    const geo = geometry(vs, tri, colors, uv);
    comb(geo, line, n, sides + 1, 0.43 + 0.62 / (1 + max * 8));
    const normal = geo.getAttribute("normal");
    const cursor = new T.Vector3(),
      edge = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const a = i * (sides + 1),
        b = a + sides;
      cursor.fromBufferAttribute(normal, a).add(edge.fromBufferAttribute(normal, b)).normalize();
      normal.setXYZ(a, cursor.x, cursor.y, cursor.z);
      normal.setXYZ(b, cursor.x, cursor.y, cursor.z);
    }
    p.add(new T.Mesh(geo, mat));
  }
  function wisp(p: T.Object3D, points: XYZ[], thick = 0.009, col = "=#fff1d9") {
    // The thin ink trails need only two edge vertices per section. The
    // underlying volume carries the lighting and casts the main contour.
    const path = new T.CatmullRomCurve3(points.map(vec));
    const n = Math.ceil(points.length * (p.userData.compact ? 1.52 : 2.55));
    const ink = new T.Color(col.slice(1));
    const points3d: number[] = [],
      tri: number[] = [],
      colours: number[] = [];
    const taper = [0, thick, thick * 0.711, thick * 0.334, 0.00007];
    const axis = new T.Vector3(),
      forward = new T.Vector3(0, 0, 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        origin = path.getPoint(t),
        d = path.getTangent(t);
      axis.crossVectors(forward, d).normalize().multiplyScalar(radius(taper, t));
      points3d.push(
        origin.x - axis.x,
        origin.y - axis.y,
        origin.z,
        origin.x + axis.x,
        origin.y + axis.y,
        origin.z,
      );
      colours.push(ink.r, ink.g, ink.b, ink.r, ink.g, ink.b);
      if (i) tri.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    const geo = geometry(points3d, tri, colours);
    comb(geo, points, n, 2, 1.04);
    p.add(new T.Mesh(geo, silk));
  }
  return { mat, lock, wisp, strand, ball, R };
}
export type Fibres = ReturnType<typeof fibres>;
