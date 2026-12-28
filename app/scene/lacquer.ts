import { calligraphy } from "./calligraphy";
import * as T from "three";
import { group, renderer, batch, dispose, geometry, lights, studio, turn } from "./form";
import type { Box, Draw, Frame } from "../../lib/placement";
const { mesh, ball, box, disk, hoop } = studio();
const gold = "+#e7a74a",
  bronze = "+#ac6122",
  iron = "~#312930",
  red = "~#822519",
  wood = "#5b2a1c",
  ink = "*#141016";
const brass = "+#ffd379";
function outline(root: T.Object3D, w: number, h: number, inset: number, z: number, r: number, c: string) {
  for (const d of [-1, 1]) {
    box(root, c, 0, d * (h / 2 - inset), z, w - 2 * inset + r, r, r);
    box(root, c, d * (w / 2 - inset), 0, z, r, h - 2 * inset, r);
  }
}
function chute(frame: T.Object3D, w: number, h: number, depth: number, r: number) {
  // The interior narrows under the plane of the open shutters. Each row of
  // timber has a lit upper lip and a darker wall as it recedes.
  const vertices: number[] = [],
    triangles: number[] = [],
    tints: number[] = [];
  const levels = [0, 0.041, 0.046, 0.09, 0.16, 0.173, 0.221, 0.296, 0.311, 0.491];
  const shades = [
    0x40241d, 0x7d4828, 0x1d1014, 0x321920, 0x14101a, 0x5e3020, 0x21121a, 0x150f18, 0x341e1c, 0x0c0910,
  ];
  for (const [j, t] of levels.entries()) {
    const x = w * (0.5 - 0.584 * t),
      y = h * (0.5 - 0.646 * t),
      z = -depth * (0.59 + 0.62 * t);
    const color = new T.Color(shades[j]);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      vertices.push(x * a, y * b, z);
      const f = b > 0 ? 1.13 : 0.64;
      tints.push(color.r * f, color.g * f, color.b * f);
    }
    if (j)
      for (let k = 0; k < 4; k++) {
        const a = j * 4 + k,
          b = j * 4 + ((k + 1) % 4);
        triangles.push(a - 4, b - 4, a, b - 4, b, a);
      }
  }
  mesh(frame, geometry(vertices, triangles, tints), "=#ffffff");
  mesh(frame, new T.PlaneGeometry(w + r, h + r), "=#0b0910", 0, 0, -depth + 0.92 * r);
  for (let i = 0; i < 6; i++)
    for (const d of [-1, 1]) {
      const x = ((i - 2.5) * w) / 6.56;
      ball(frame, "=#825442", x, d * h * 0.424, -depth * 0.591, r * 0.25, r * 0.16, 0.71, 7);
      box(frame, "=#241116", x, d * h * 0.418, -depth * 0.595, 0.765, h * 0.062, 0.34);
    }
}
function flash(p: T.Object3D) {
  const pts = [0, 0, 0],
    idx: number[] = [];
  for (let j = 0; j < 8; j++) {
    const a = (turn * j) / 8,
      q = j % 2 ? 0.185 : 1;
    pts.push(Math.cos(a) * q * 0.687, Math.sin(a) * q, 0);
    idx.push(0, j + 1, ((j + 1) % 8) + 1);
  }
  const mesh = new T.InstancedMesh(geometry(pts, idx), new T.MeshBasicMaterial({ color: 0xfff6bd }), 16);
  mesh.frustumCulled = false;
  p.add(mesh);
  const dummy = new T.Object3D();
  return (b: Box | undefined, t: number) => {
    mesh.visible = !!b && t > 0.427 && t < 1.817;
    if (!b || !mesh.visible) return;
    for (let i = 0; i < 16; i++) {
      const u = Math.min(1, Math.max(0, (t - 0.427 - (i % 6) * 0.116) / 0.794));
      const phase = (turn * i) / 16;
      const x = b.x + b.w * (0.5 + Math.cos(phase) * (0.138 + 0.266 * u));
      const y = b.y + b.h * (0.535 + Math.sin(phase) * (0.059 + 0.28 * u) - 0.179 * u);
      dummy.position.set(x, -y, 165);
      dummy.rotation.z = 0.887 * u;
      dummy.scale.setScalar(Math.sin(Math.PI * u) * (0.042 + 0.024 * (i % 3)) * b.h);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
function trap(stage: T.Object3D, atlas: T.Texture, rect: Box, i: number) {
  const { w, h } = rect;
  const r = Math.max(2.2, Math.min(w / 52, h / 19, 6));
  const p = group(stage, rect.x + w / 2, -rect.y - h / 2, 0);
  const frame = group(p);
  const W = w - r * 3.86,
    H = h - r * 3.92;
  box(frame, ink, 0, -r * 0.25, -w - 2, w, h - r * 0.51, r);
  box(frame, wood, 0, r * 0.31, -w + 0.11, w - r * 0.16, h - r * 0.73, r * 0.86);
  outline(frame, w, h, r * 0.58, r * 0.558, r * 0.886, bronze);
  outline(frame, w, h, r * 1.14, r * 0.849, r * 0.494, gold);
  outline(frame, w, h, r * 1.57, r * 0.68, r * 0.425, iron);
  outline(frame, w, h, r * 1.717, r * 0.978, r * 0.108, brass);
  chute(frame, W, H, w, r);
  const glint = new T.MeshBasicMaterial({
    color: 0xffe299,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (const s of [-1, 1]) {
    box(frame, glint, s * (w / 2 - r * 1.06), 0, 1.3 * r, 0.85 * r, h - r * 1.55, 0.47);
    box(frame, glint, 0, s * (h / 2 - r * 1.14), 1.37 * r, w - r * 1.4, r * 0.61, 0.37);
    for (const u of [-1, 1]) {
      // Stepped corner plates, ornamental brass fasteners and screw slots.
      const x = s * (w / 2 - r * 1.977),
        y = u * (h / 2 - r * 1.983);
      const k = group(frame, x, y, 1.351 * r);
      box(k, gold, 0, 0, 0, r * 2.941, r * 2.941, r * 0.263);
      box(k, bronze, -s * r * 0.885, 0, 0, r * 3.59, r * 1.761, r * 0.36);
      box(k, bronze, 0, -u * r * 0.885, 0.01, r * 1.761, r * 3.59, r * 0.36);
      ball(k, iron, 0, 0, r * 0.156, r * 0.841, r * 0.841, r * 0.334, 12);
      ball(k, brass, 0, 0, r * 0.342, r * 0.539, r * 0.539, r * 0.312, 13);
      box(k, wood, 0, 0, r * 0.623, r * 0.607, r * 0.122, r * 0.117).rotation.z = s * u * 0.84;
      const pivot = group(frame, s * (W / 2 + 0.102 * r), u * H * 0.237, r * 1.553);
      const size = Math.min(H * 0.341, r * 7.28);
      disk(pivot, iron, 0, 0, 0, r * 0.817, r * 0.817, size, 16);
      for (const b of [-1, 0, 1]) {
        disk(pivot, b ? gold : bronze, 0, size * 0.304 * b, 0, r * 0.87, r * 0.87, size * 0.259, 16);
        disk(pivot, brass, 0, size * 0.304 * b + size * 0.088, 0, r * 0.906, r * 0.906, size * 0.041, 14);
      }
    }
  }
  batch(frame);
  const sides = [-1, 1].map((s) => {
    // Local Y is the hinge axis. Each leaf has a separate UV half and a
    // thick iron edge. With the frame seen from above, the lips mask its pivot.
    const leaf = group(p, (s * W) / 2, 0, r * 1.188);
    const length = W * 0.5 - r * 0.228;
    const panel = group(leaf, -s * length * 0.5, 0, 0);
    const plate = new T.PlaneGeometry(length, H);
    const uv = plate.getAttribute("uv");
    for (let j = 0; j < uv.count; j++) {
      const u = (i % 2) * 0.5 + (s === -1 ? 0 : 0.25) + uv.getX(j) * 0.25;
      const v = (i > 1 ? 0 : 0.5) + uv.getY(j) * 0.5;
      uv.setXY(j, u, v);
    }
    const mat = new T.MeshPhongMaterial({ map: atlas, shininess: 12, specular: 0x171018 });
    mesh(panel, plate, mat);
    box(panel, iron, 0, 0, -r * 0.777, length, H, r * 1.46);
    box(panel, gold, -s * (length / 2 - 0.552), 0, 0, 0.989, H, 0.469);
    for (const u of [-1, 1]) {
      box(panel, bronze, 0, u * (H / 2 - 1.42), 0.023, length, 0.885, 0.378);
      box(panel, brass, 0, u * (H / 2 - 2.915), 0.021, length, 0.467, 0.241);
      const x = s * (length * 0.5 - r * 0.962),
        y = u * H * 0.237;
      box(panel, bronze, x, y, r * 0.155, r * 3.46, r * 1.906, r * 0.398);
      box(panel, gold, x - r * 0.859 * s, y, r * 0.36, r * 2.543, r * 1.313, r * 0.3);
      ball(panel, iron, x - r * 1.459 * s, y, r * 0.597, r * 0.511, r * 0.511, r * 0.192, 10);
      ball(panel, brass, x - r * 1.459 * s, y, r * 0.782, r * 0.266, r * 0.266, r * 0.185, 10);
    }
    batch(panel);
    return { leaf, s, mat };
  });
  return (a: number, emphasis: number, winning: boolean, hover: boolean) => {
    for (const { leaf, s, mat } of sides) {
      leaf.rotation.y = -s * a * 1.476;
      mat.color.setScalar(1 - 0.46 * a);
      mat.emissive.set(hover ? 0xc88937 : winning ? 0x9b6923 : 0x7d390e);
      mat.emissiveIntensity = a > 0 ? 0 : hover ? 0.173 : winning ? 0.287 * emphasis : emphasis * 0.137;
    }
    glint.opacity = hover ? 1 : winning ? 0.856 : 0.22 + emphasis * 0.341;
    glint.color.set(hover ? 0xffe398 : winning ? 0x9cffc4 : 0xffbf4d);
  };
}
function holder(stage: T.Object3D, b: Box) {
  const { x, y, w, h } = b;
  const p = group(stage, x + w / 2, -y - h / 2, 5);
  const d = Math.min(5, w / 120, h * 0.061);
  box(p, ink, 0, 0, -2, w, h, 4);
  box(p, red, 0, 0, -1, w - 2 * d, h - d * 2, 4);
  box(p, "~#391d1c", 0, 0, 0, w - d * 3, h - d * 3, 3);
  outline(p, w, h, d * 0.67, 2, d * 0.57, bronze);
  outline(p, w, h, d * 1.218, 2, d * 0.22, gold);
  for (let i = 0; i < 10; i++) {
    const x = ((i - 4.5) * w) / 10;
    box(p, "*#291820", x, 0, 1.52, w * 0.1 - d * 2.52, h - d * 4.29, 0.469);
    hoop(p, "*#825339", x, 0, 2, Math.min(w / 43, h / 3.5), d * 0.106).scale.y = 1.33;
    if (i < 9) box(p, bronze, x + w / 20, 0, 2, d * 0.25, h - 3 * d, d * 0.13);
    for (const s of [-1, 1]) ball(p, brass, x, s * (h / 2 - d), 2.17, d * 0.474, d * 0.474, d * 0.437, 9);
  }
  batch(p);
}
function coinGeometry() {
  const verts = [0, 0, 0.067],
    faces: number[] = [],
    uv = [0.5, 0.5],
    segments = 32;
  for (let j = 0; j < segments; j++) {
    const a = (j * turn) / segments,
      c = Math.cos(a),
      s = Math.sin(a);
    verts.push(0.483 * c, 0.809 * s, 0.067);
    uv.push(0.5 + 0.413 * c, 0.5 + 0.471 * s);
    faces.push(0, j + 1, ((j + 1) % segments) + 1);
  }
  return geometry(verts, faces, undefined, uv);
}
function bullion(scene: T.Scene, texture: T.Texture) {
  const face = coinGeometry();
  const side = new T.CylinderGeometry(0.49, 0.487, 0.124, 32, 1).rotateX(Math.PI / 2).scale(1, 1.66, 1);
  const rim = new T.TorusGeometry(0.481, 0.016, 5, 32).scale(1, 1.672, 1).translate(0, 0, 0.063);
  const instances = (geom: T.BufferGeometry, material: T.Material) => {
    const m = new T.InstancedMesh(geom, material, 50);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);
    return m;
  };
  const coins = instances(
    face,
    new T.MeshPhongMaterial({
      map: texture,
      emissive: 0x492404,
      side: T.DoubleSide,
      specular: 0x927134,
      bumpMap: texture,
      bumpScale: 0.146,
      shininess: 36,
    }),
  );
  const metal = instances(
    side,
    new T.MeshPhongMaterial({ color: 0xc78115, specular: 0xffe59b, shininess: 44 }),
  );
  const bright = instances(
    rim,
    new T.MeshPhongMaterial({ color: 0xffc239, specular: 0xffebb2, shininess: 40 }),
  );
  const shadow = instances(
    new T.CircleGeometry(0.537, 20).scale(1, 1.6, 1),
    new T.MeshBasicMaterial({ color: 0x130713, transparent: true, opacity: 0.507, depthWrite: false }),
  );
  const all = [coins, metal, bright, shadow];
  const dummy = new T.Object3D(),
    tint = new T.Color();
  return (frame: Frame) => {
    frame.coins.forEach((f, i) => {
      const depth = 34 + f.layer * 5.61 + f.float * 133;
      dummy.position.set(f.x + 1.6 + f.float * 2, -f.y - f.w * (0.14 + f.float * 0.227), depth - f.w * 0.422);
      dummy.scale.setScalar(f.w);
      dummy.rotation.set(0, 0, f.angle);
      dummy.updateMatrix();
      shadow.setMatrixAt(i, dummy.matrix);
      dummy.position.set(f.x, -f.y, depth);
      dummy.rotation.set(f.tilt, f.face, f.angle);
      dummy.updateMatrix();
      tint.setScalar(f.shade);
      for (const m of [coins, metal, bright]) {
        m.setMatrixAt(i, dummy.matrix);
        m.setColorAt(i, tint);
      }
    });
    for (const m of all) {
      m.count = frame.coins.length;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
export function lacquer(canvas: HTMLCanvasElement, wake: () => void): Draw {
  const r = renderer(canvas, true);
  const scene = new T.Scene();
  lights(scene);
  const stage = group(scene);
  const camera = new T.OrthographicCamera(0, 1, 0, -1, 1, 5100);
  camera.position.z = 2200;
  const load = (path: string) => {
    const map = new T.TextureLoader().load(path, wake);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy());
    return map;
  };
  const atlas = load("/trappes.webp");
  const shine = flash(scene);
  const title = calligraphy(scene);
  let places: Box[] = [];
  const apply = bullion(scene, load("/koban-or.webp"));
  let traps: ReturnType<typeof trap>[] = [];
  canvas.dataset.render = "3d";
  return {
    resize(w, h, pits, bank, ratio) {
      r.setPixelRatio(ratio);
      r.setSize(w, h, false);
      camera.right = w;
      camera.bottom = -h;
      camera.updateProjectionMatrix();
      dispose(stage, true);
      stage.clear();
      places = pits;
      if (pits.length) title.prepare(pits.length === 2);
      traps = pits.map((p, i) => trap(stage, atlas, p, i));
      if (bank) holder(stage, bank);
    },
    render(f) {
      traps.forEach((update, i) => update(f.doors[i], f.emphasis, i === f.winning, i === f.hover));
      apply(f);
      shine(f.coins.length ? places[f.winning] : undefined, f.time);
      title.render(places, f.call);
      r.render(scene, camera);
      canvas.dataset.ready = "true";
    },
    close() {
      dispose(scene);
      atlas.dispose();
      r.dispose();
    },
  };
}
