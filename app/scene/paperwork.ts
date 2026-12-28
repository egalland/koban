import * as T from "three";
import { group, clamp, geometry, turn } from "./form";
import { fanPrint, landscape } from "./brocade";
import { shop, bevel, cord, brass, black, gold, fire, lacquer, blue, ink, milk, type Cue } from "./regalia";

const { mesh, disk, ball, hoop, strand } = shop;

export function fan(root: T.Group) {
  const base = group(root, -0.054, -0.122, -0.016);
  const hinge = group(base);
  hinge.scale.setScalar(0.756);
  const count = 20;
  // Share each crease between neighbouring panels. As the fan closes,
  // the missing arc length becomes fold depth. Every rib meets the hinge.
  const rings = [0.441, 0.465, 0.482, 0.499, 1.286, 1.304, 1.329, 1.348];
  const pos: number[] = [],
    tri: number[] = [],
    uv: number[] = [],
    tone: number[] = [];
  const span = 2.257;
  const borders = [0x591912, 0xca3620, 0xffd26e, 0xffffff, 0xffffff, 0xffcf70, 0xb35415, 0x29121a];
  for (let i = 0; i <= count; i++) {
    const a = span * (i / count - 0.5);
    for (const [j, r] of rings.entries()) {
      pos.push(r * Math.sin(a), r * Math.cos(a), 0);
      const light = i % 2 ? 0.54 : 1.04;
      const v = new T.Color(borders[j]).multiplyScalar(light);
      tone.push(v.r, v.g, v.b);
      uv.push(0.5 + 0.393 * r * Math.sin(a), clamp(0.015 + 0.91 * (r * Math.cos(a) - 0.23)));
      if (i && j) {
        const k = i * rings.length + j,
          n = rings.length;
        tri.push(k - n - 1, k - 1, k - n, k - n, k - 1, k);
      }
    }
  }
  const geo = geometry(pos, tri, tone, uv);
  const cloth = mesh(
    hinge,
    geo,
    new T.MeshBasicMaterial({ map: fanPrint(), vertexColors: true, side: T.DoubleSide }),
  );
  cloth.userData.live = true;
  cloth.frustumCulled = false;
  const points = geo.getAttribute("position") as T.BufferAttribute;
  points.setUsage(T.DynamicDrawUsage);
  const ribs = new T.InstancedMesh(
    new T.CylinderGeometry(0.0105, 0.023, 1.32, 7),
    new T.MeshPhongMaterial({ color: 0xb46624, shininess: 27, specular: 0xfcc261 }),
    count / 2 - 1,
  );
  ribs.frustumCulled = false;
  ribs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  hinge.add(ribs);
  const dummy = new T.Object3D();
  const ends = [-1, 1].map((s) => {
    const g = group(hinge);
    bevel(g, black, 0, 0.648, 0, 0.073, 1.413, 0.054, 0.023);
    bevel(g, brass, 0, 0.647, 0.028, 0.052, 1.39, 0.008);
    bevel(g, lacquer, 0, 0.645, 0.033, 0.031, 1.31, 0.007);
    for (const j of [0.188, 0.293, 0.407, 1.22, 1.301]) {
      ball(g, gold, 0, j, 0.045, 0.02, 0.02, 0.012, 9);
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.509 + i * 0.141;
      strand(
        g,
        gold,
        [
          [0.012 * s, y, 0.039],
          [-0.012 * s, y + 0.047, 0.039],
          [0.012 * s, y + 0.086, 0.039],
        ],
        [0.003, 0.009, 0.002],
        1,
        6,
        4,
      );
    }
    return g;
  });
  const tassel = cord(base, -0.008, -0.038, 0.018, 0.764);
  disk(base, black, 0, 0.019, 0.01, 0.067, 0.042, 0.244).rotation.z = -0.13;
  for (const [c, z, r] of [
    [ink, 0.04, 0.099],
    [brass, 0.068, 0.084],
    [gold, 0.086, 0.07],
    [lacquer, 0.105, 0.043],
  ] as const)
    ball(base, c, 0, 0, z, r, r, 0.025, 23);
  ball(base, milk, -0.011, 0.016, 0.129, 0.012, 0.014, 0.006, 10);
  return (age: number, s: Cue) => {
    const f = clamp(s.show * 1.53 - 0.59 + 0.105 * s.play);
    const open = 0.023 + 0.977 * f * f * (3 - 2 * f);
    const fold =
      Math.sqrt(
        Math.max(0, Math.sin((0.5 * span) / count) ** 2 - Math.sin((0.5 * span * open) / count) ** 2),
      ) +
      0.033 * open;
    const wave = s.elapsed * 8.15;
    for (let i = 0; i <= count; i++) {
      const a = span * open * (i / count - 0.5);
      const pitch = Math.atan(fold) * (i % 2 ? -1 : 1);
      const dx = Math.cos(pitch) * Math.sin(a),
        dy = Math.cos(pitch) * Math.cos(a),
        dz = Math.sin(pitch);
      for (const [j, r] of rings.entries()) {
        const flutter = 0.016 * s.play * Math.sin(wave - 0.427 * i) * r * r;
        points.setXYZ(i * rings.length + j, r * dx, r * dy, r * dz + flutter);
      }
      if (i === 0 || i === count) {
        const guard = ends[i === 0 ? 0 : 1];
        guard.rotation.set(pitch, 0, -a, "ZXY");
        guard.position.z = 0.006;
      } else if (i % 2 === 0) {
        dummy.rotation.set(pitch, 0, -a, "ZXY");
        dummy.position.set(0.66 * dx, 0.66 * dy, 0.66 * dz + 0.012);
        dummy.updateMatrix();
        ribs.setMatrixAt(i / 2 - 1, dummy.matrix);
      }
    }
    points.needsUpdate = true;
    ribs.instanceMatrix.needsUpdate = true;
    hinge.rotation.y = 0.097 + 0.537 * Math.sin(wave) * s.play;
    hinge.rotation.x = 0.107 + 0.341 * s.play * Math.cos(wave - 0.21);
    base.rotation.z = 0.067 + 0.105 * Math.sin(wave - 0.224);
    tassel.rotation.z = -0.38 + 0.14 * Math.sin(age * 3.5) + 0.39 * s.play * Math.sin(wave - 1.42);
    tassel.rotation.x = -0.25 * s.play * Math.sin(wave - 0.91);
  };
}

export function kakemono(root: T.Group) {
  const top = group(root, 0.403, 0.798, -0.037);
  const ends = [group(top), group(top, 0, -1.489)];
  for (const g of ends) {
    disk(g, lacquer, 0, 0, 0, 0.071, 0.071, 1.31, 32).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      for (const [x, r, w, c] of [
        [0.527, 0.076, 0.018, gold],
        [0.561, 0.083, 0.045, black],
        [0.603, 0.087, 0.042, brass],
        [0.623, 0.085, 0.014, ink],
        [0.652, 0.093, 0.051, black],
        [0.678, 0.096, 0.018, gold],
        [0.698, 0.074, 0.026, fire],
      ] as const) {
        disk(g, c, s * x, 0, 0, r, r, w, 26).rotation.z = Math.PI / 2;
      }
      for (let j = 0; j < 10; j++) {
        const a = (turn * j) / 10;
        ball(g, gold, s * 0.65, 0.091 * Math.sin(a), 0.091 * Math.cos(a), 0.011, 0.012, 0.012, 8);
      }
      ball(g, brass, s * 0.718, 0, 0, 0.038, 0.059, 0.059);
    }
  }
  const grip = group(root, -0.092, 0, -0.076);
  disk(grip, blue, 0, -0.043, 0, 0.064, 0.061, 0.784);
  for (let i = 0; i < 7; i++) disk(grip, i % 2 ? brass : gold, 0, 0.247 - i * 0.089, 0, 0.069, 0.069, 0.021);
  const fringe = cord(ends[0], 0.57, -0.026, 0, 0.717);
  const tie = group(top);
  strand(
    tie,
    brass,
    [
      [-0.527, 0.01, -0.003],
      [-0.274, 0.155, -0.021],
      [0, 0.252, -0.032],
      [0.258, 0.16, -0.024],
      [0.527, 0.01, 0],
    ],
    0.012,
  );
  ball(tie, lacquer, 0, 0.251, -0.031, 0.034);
  hoop(tie, gold, 0, 0.305, -0.032, 0.044, 0.008, 20);
  const nx = 10,
    ny = 24;
  const coords: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = i / nx - 0.5,
        v = j / ny;
      coords.push(x * 1.075, -v * 1.485, 0);
      uv.push(i / nx, 1 - v);
      colors.push(1, 1, 1);
      if (i && j) {
        const n = nx + 1,
          k = j * n + i;
        indices.push(k - n - 1, k - 1, k - n, k - n, k - 1, k);
      }
    }
  }
  const geo = geometry(coords, indices, colors, uv);
  const surface = mesh(
    top,
    geo,
    new T.MeshBasicMaterial({ map: landscape(), side: T.DoubleSide, vertexColors: true }),
  );
  surface.userData.live = true;
  surface.frustumCulled = false;
  const vertices = geo.getAttribute("position") as T.BufferAttribute;
  const paint = geo.getAttribute("color") as T.BufferAttribute;
  const tex = geo.getAttribute("uv") as T.BufferAttribute;
  for (const d of [vertices, paint, tex]) d.setUsage(T.DynamicDrawUsage);
  return (age: number, s: Cue) => {
    const f = clamp((s.show - 0.59) * 1.295 + 0.52 * s.play);
    const open = 0.109 + 0.891 * f * f * (3 - 2 * f);
    const height = 1.485 * open,
      breeze = Math.sin(s.elapsed * 5.762);
    const tilt = 0.093 * Math.sin(s.elapsed * 5.762 - 0.62) * open;
    const bottom = 0.114 * breeze * open;
    ends[1].position.set(0, -height, bottom);
    ends[1].rotation.set(-open * 13.9, 0, tilt, "ZXY");
    for (let j = 0; j <= ny; j++) {
      const t = j / ny;
      const ripple = age * 6.468 - 5.73 * t;
      const bow = Math.sin(t * Math.PI) * open;
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          x = (u - 0.5) * 1.075,
          k = j * (nx + 1) + i;
        const z = bottom * t + 0.048 + 0.173 * bow * (0.49 + 0.44 * Math.sin(ripple) - 0.65 * x * x);
        vertices.setXYZ(k, x * (1 - 0.016 * bow), -t * height + x * tilt * t * t, z);
        tex.setXY(k, u, 1 - t * open);
        const shade =
          (0.896 + 0.107 * Math.cos(ripple) * bow + 0.054 * Math.sin(t * 18 + age * 3) * x) *
          (0.62 + 0.38 * clamp((1 - t) * 10)) *
          (0.81 + 0.19 * clamp(t * 10));
        paint.setXYZ(k, shade, shade, shade);
      }
    }
    vertices.needsUpdate = paint.needsUpdate = tex.needsUpdate = true;
    top.position.y = 0.054 + open * 0.728;
    top.rotation.z = 0.056 * Math.sin(age * 4.85);
    top.rotation.y = 0.089 * Math.sin(age * 3.38);
    fringe.rotation.z = 0.24 - 0.224 * Math.cos(age * 7.31);
    tie.rotation.x = -0.128 - 0.23 * Math.sin(age * 6.17);
  };
}
