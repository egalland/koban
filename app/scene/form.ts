import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export type XYZ = [number, number, number];
export type Ink = string | T.Material;
export const PI = Math.PI,
  turn = PI * 2;
export const vec = (a: XYZ) => new T.Vector3(...a);
export const clamp = (a: number, l = 0, h = 1) => Math.max(l, Math.min(h, a));
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  g.userData.compact = p.userData.compact;
  return g;
}
export function geometry(points: number[], ids: number[], colors?: number[], uv?: number[]) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  if (colors) geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  if (uv) geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ids);
  geo.computeVertexNormals();
  return geo;
}
// Create one palette per WebGL scene. A material can be shared by all
// objects of the same finish. Pigment and hand-painted shade live in vertices.
export function studio() {
  const clay = new T.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x15120f });
  const silk = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x343032 });
  const gold = new T.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0xffcc66 });
  const matte = new T.MeshLambertMaterial({ vertexColors: true });
  const dye = new T.MeshBasicMaterial({ vertexColors: true });
  const mesh = (p: T.Object3D, geo: T.BufferGeometry, ink: Ink, x = 0, y = 0, z = 0) => {
    let mat: T.Material;
    if (typeof ink === "string") {
      mat = ink.startsWith("+")
        ? gold
        : ink.startsWith("~")
          ? silk
          : ink.startsWith("*")
            ? matte
            : ink.startsWith("=")
              ? dye
              : clay;
      const c = new T.Color(ink.slice(ink.indexOf("#")));
      const old = geo.getAttribute("color");
      const pixels = new Float32Array(geo.getAttribute("position").count * 3);
      for (let i = 0; i < pixels.length; i += 3) {
        pixels[i] = c.r * (old ? old.getX(i / 3) : 1);
        pixels[i + 1] = c.g * (old ? old.getY(i / 3) : 1);
        pixels[i + 2] = c.b * (old ? old.getZ(i / 3) : 1);
      }
      geo.setAttribute("color", new T.BufferAttribute(pixels, 3));
    } else mat = ink;
    const obj = new T.Mesh(geo, mat);
    p.add(obj);
    obj.position.set(x, y, z);
    return obj;
  };
  const ball = (p: T.Object3D, c: Ink, x: number, y: number, z: number, a: number, b = a, d = a, n = 18) => {
    if (p.userData.compact) n = Math.max(6, Math.round(n * 0.56));
    const m = mesh(p, new T.SphereGeometry(1, n, Math.ceil(n * 0.7)), c, x, y, z);
    m.scale.set(a, b, d);
    return m;
  };
  const box = (p: T.Object3D, c: Ink, x: number, y: number, z: number, w: number, h: number, d: number) =>
    mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z);
  const disk = (
    p: T.Object3D,
    c: Ink,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    h: number,
    n = 24,
  ) =>
    mesh(
      p,
      new T.CylinderGeometry(a, b, h, p.userData.compact ? Math.max(7, Math.floor(n * 0.61)) : n),
      c,
      x,
      y,
      z,
    );
  const hoop = (p: T.Object3D, c: Ink, x: number, y: number, z: number, r: number, d: number, n = 28) =>
    mesh(
      p,
      new T.TorusGeometry(r, d, p.userData.compact ? 5 : 7, p.userData.compact ? Math.ceil(n * 0.65) : n),
      c,
      x,
      y,
      z,
    );
  // Variable-width swept section. The reference axis keeps the broad side
  // of a lock of hair towards the face, even through inflection points.
  const strand = (p: T.Object3D, c: Ink, ctrl: XYZ[], r: number | number[], depth = 1, n = 10, sides = 8) => {
    if (p.userData.compact) {
      sides = Math.min(6, sides);
      n = Math.max(ctrl.length - 1, Math.ceil(n * 0.55));
    }
    const curve = new T.CatmullRomCurve3(ctrl.map(vec));
    const width = typeof r === "number" ? [r, r] : r;
    const pts: number[] = [],
      tri: number[] = [],
      tone: number[] = [];
    const f = new T.Vector3(0, 0, 1),
      alt = new T.Vector3(0, 1, 0);
    let last: T.Vector3 | undefined;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = u * (width.length - 1),
        k = Math.min(width.length - 2, Math.floor(a)),
        radius = Math.max(0.0002, T.MathUtils.lerp(width[k], width[k + 1], a - k));
      const centre = curve.getPoint(u),
        dir = curve.getTangent(u);
      const normal = new T.Vector3().crossVectors(Math.abs(dir.z) > 0.985 ? alt : f, dir).normalize();
      if (last && normal.dot(last) < 0) normal.negate();
      last = normal;
      const axis = new T.Vector3().crossVectors(dir, normal);
      for (let j = 0; j < sides; j++) {
        const t = (turn * j) / sides,
          idx = i * sides + j,
          next = i * sides + ((j + 1) % sides);
        pts.push(
          ...centre
            .clone()
            .addScaledVector(normal, radius * Math.cos(t))
            .addScaledVector(axis, radius * depth * Math.sin(t))
            .toArray(),
        );
        const shade = 0.81 + 0.19 * Math.sin(t);
        tone.push(shade, shade, shade);
        if (i) tri.push(idx - sides, next - sides, idx, next - sides, next, idx);
      }
    }
    for (let j = 1; j < sides - 1; j++) {
      const a = n * sides;
      tri.push(0, j + 1, j, a, a + j, a + j + 1);
    }
    return mesh(p, geometry(pts, tri, tone), c);
  };
  // Stack of cross-sections, specified from bottom to top.
  const profile = (p: T.Object3D, c: Ink, rows: [number, number, number, number?][], sides = 36) => {
    const pts: number[] = [],
      tri: number[] = [];
    rows.forEach(([y, w, d, z = 0], i) => {
      for (let j = 0; j < sides; j++) {
        const angle = (turn * j) / sides;
        pts.push(w * Math.sin(angle), y, z + d * Math.cos(angle));
        const k = i * sides + j,
          l = i * sides + ((j + 1) % sides);
        if (i) tri.push(k - sides, l - sides, k, l - sides, l, k);
      }
    });
    return mesh(p, geometry(pts, tri), c);
  };
  return { mesh, ball, box, disk, hoop, strand, profile };
}
export type Studio = ReturnType<typeof studio>;
// Only bake the immediate, unarticulated children of each bone.
export function batch(root: T.Object3D) {
  const buckets = new Map<T.Material, T.Mesh[]>();
  for (const o of root.children.slice()) {
    if (!(o instanceof T.Mesh)) {
      batch(o);
      continue;
    }
    if (o.userData.live || Array.isArray(o.material) || o.children.length || o instanceof T.InstancedMesh)
      continue;
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material)!.push(o);
  }
  for (const [mat, list] of buckets) {
    if (list.length < 2) continue;
    const parts = list.map((o) => {
      o.updateMatrix();
      const g = o.geometry.clone();
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      if (!(mat instanceof T.ShaderMaterial) && !("map" in mat && mat.map)) g.deleteAttribute("uv");
      g.applyMatrix4(o.matrix);
      root.remove(o);
      o.geometry.dispose();
      return g;
    });
    const geo = mergeGeometries(parts, false);
    root.add(new T.Mesh(geo, mat));
    for (const g of parts) g.dispose();
  }
}
// Static subassemblies may span several nested transforms. Bake those
// transforms first, so all of their rivets share the same draw per material.
// Use only for fixed joinery, never a hinge or a bone.
export function joinery(root: T.Object3D) {
  root.updateWorldMatrix(true, true);
  const fixed: T.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.parent !== root && !(o instanceof T.InstancedMesh) && !o.userData.live)
      fixed.push(o);
  });
  const local = root.matrixWorld.clone().invert();
  for (const child of fixed) {
    const relative = new T.Matrix4().multiplyMatrices(local, child.matrixWorld);
    relative.decompose(child.position, child.quaternion, child.scale);
    root.add(child);
  }
  batch(root);
}
export function dispose(root: T.Object3D, preserveMaps = false) {
  const mats = new Set<T.Material>(),
    geos = new Set<T.BufferGeometry>();
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o.geometry) geos.add(o.geometry);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
    }
  });
  const maps = new Set<T.Texture>();
  for (const m of mats) {
    if ("map" in m && m.map instanceof T.Texture) maps.add(m.map);
    if (m instanceof T.ShaderMaterial && m.uniforms.pigment) maps.add(m.uniforms.pigment.value);
    m.dispose();
  }
  if (!preserveMaps) for (const map of maps) map.dispose();
  for (const g of geos) g.dispose();
}
export function renderer(canvas: HTMLCanvasElement, alpha = true) {
  const gl = canvas.getContext("webgl2", {
    alpha,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) throw Error("WebGL2 indisponible");
  const r = new T.WebGLRenderer({ canvas, context: gl, alpha, antialias: true });
  r.setClearColor(0x000000, alpha ? 0 : 1);
  return r;
}
export function lights(root: T.Object3D) {
  const hemi = new T.HemisphereLight(0xfff5e7, 0xf5c1a8, 1.45);
  const key = new T.DirectionalLight(0xfff4db, 2.25);
  key.position.set(-4, 7, 6);
  const fill = new T.DirectionalLight(0xc2dcff, 1.0);
  fill.position.set(6, 1, 4);
  const rim = new T.DirectionalLight(0xffc565, 3.8);
  rim.position.set(1, 3, -4);
  root.add(hemi, key, fill, rim);
  return { hemi, key, fill, rim };
}
