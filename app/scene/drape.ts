import * as T from "three";
import { clamp } from "./form";
import { spring } from "../../lib/gesture";

// Bake three smoothly varying weights at the vertices of each tuft or fold.
// All meshes in the same joint (including the ink edges) use the same bend.
// Only nine floats per joint are updated once the scene is running.
function flexible(root: T.Object3D, weights: (x: number, y: number, z: number) => [number, number, number]) {
  const sway = new T.Matrix3().multiplyScalar(0);
  const variants = new Map<T.Material, T.Material>();
  for (const object of root.children) {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) continue;
    const mesh = object as T.Mesh<T.BufferGeometry, T.Material>;
    const geo = mesh.geometry;
    object.updateMatrix();
    geo.applyMatrix4(object.matrix);
    object.position.setScalar(0);
    object.quaternion.identity();
    object.scale.setScalar(1);
    object.updateMatrix();
    const points = geo.getAttribute("position");
    const drivers = new Float32Array(3 * points.count);
    for (let i = 0; i < points.count; i++) {
      const [a, b, c] = weights(points.getX(i), points.getY(i), points.getZ(i));
      drivers[3 * i] = a;
      drivers[3 * i + 1] = b;
      drivers[3 * i + 2] = c;
    }
    geo.setAttribute("flex", new T.BufferAttribute(drivers, 3));
    geo.computeBoundingSphere();
    if (geo.boundingSphere) geo.boundingSphere.radius += 0.35;
    const original = mesh.material;
    let mat = variants.get(original);
    if (!mat) {
      if (original instanceof T.ShaderMaterial) {
        // Share pigment with all the ink and fabric using this print.
        mat = new T.ShaderMaterial({
          uniforms: { ...original.uniforms, sway: { value: sway } },
          side: original.side,
          vertexColors: original.vertexColors,
          fragmentShader: original.fragmentShader,
          vertexShader:
            "uniform mat3 sway; attribute vec3 flex;\n" +
            original.vertexShader.replace(/\bposition\b/g, "(position+sway*flex)"),
        });
      } else {
        mat = original.clone();
        mat.onBeforeCompile = (program) => {
          program.uniforms.sway = { value: sway };
          program.vertexShader =
            "uniform mat3 sway; attribute vec3 flex;\n" +
            program.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\ntransformed+=sway*flex;",
            );
        };
        mat.customProgramCacheKey = () => "genzo-wind";
      }
      variants.set(original, mat);
    }
    mesh.material = mat;
  }
  return sway;
}
export function drape(
  hair: T.Group,
  beard: T.Group,
  whiskers: T.Group,
  ties: T.Group,
  arm: T.Group,
  fist: T.Group,
) {
  const locks = flexible(hair, (x, y) => {
    const u = clamp((-x - 0.065) / 1.39);
    return [u * u, u * u * clamp(y + 0.59), u * u * (2 * u - 1)];
  });
  const ends = flexible(beard, (x, y) => {
    const u = clamp((-y - 0.05) / 1.14);
    return [u * u, u * u * clamp((x - u * 0.18) * 2.8, -1, 1), u * u * u];
  });
  const tips = flexible(whiskers, (x) => {
    const t = clamp((Math.abs(x) - 0.098) / 0.78);
    return [t * t, t * t * Math.sign(x), t * t * t];
  });
  const braids = flexible(ties, (x, y) => {
    const u = clamp((Math.hypot(x, y) - 0.31) / 1.16);
    return [u * u, u * u * clamp(2 * y + 1, -1, 1), u * u * u];
  });
  const sleeve = (x: number, y: number): [number, number, number] => {
    const u = clamp((-0.14 - y) / 1.32);
    return [u * u, u * clamp((x + 0.4) * 1.59, -1, 1), u * u * u];
  };
  const hems = [flexible(arm, sleeve), flexible(fist, sleeve)];
  const hairLag = spring(1.47, 0.53),
    chinLag = spring(1.25, 0.62),
    beardLag = spring(2.07, 0.54),
    laceLag = spring(1.04, 0.47);
  const robe = spring(1.72, 0.59),
    sleeveLag = spring(1.5, 0.57);
  return (
    time: number,
    dt: number,
    quiet: boolean,
    head: T.Group,
    voice: number,
    wind: number,
    gesture: number,
  ) => {
    const { x, y, z } = head.rotation;
    const pull = y + 0.53 * z;
    const jaw = x + 0.166 * voice;
    const side = clamp(chinLag(pull, dt, quiet) - pull, -0.42, 0.42);
    const bend = clamp(beardLag(jaw, dt, quiet) - jaw, -0.39, 0.39);
    const lift = clamp(hairLag(x - z + 0.18 * y, dt, quiet) - (x - z + 0.18 * y), -0.35, 0.35);
    const lag = clamp(laceLag(z + 0.43 * x, dt, quiet) - z - 0.43 * x, -0.29, 0.29);
    const fold = clamp(robe(arm.position.y, dt, quiet) - arm.position.y, -0.35, 0.35);
    const hem = clamp(sleeveLag(gesture, dt, quiet) - gesture, -0.48, 0.48);
    if (quiet) {
      for (const field of [locks, ends, tips, braids, ...hems]) field.multiplyScalar(0);
      return;
    }
    const ripple = Math.sin(time * 4.876 + 0.91) + 0.54 * Math.sin(time * 6.719);
    const breath = Math.sin(time * 2.35);
    locks.set(
      -0.046 * wind,
      0.029 * ripple,
      0,
      0.107 * wind + 0.39 * lift,
      0.063 * ripple,
      0.073 * breath,
      0.12 * side,
      -0.036 * ripple,
      0.042 * wind,
    );
    ends.set(
      0.41 * side + 0.072 * wind,
      0.024 * ripple,
      0.043 * breath,
      0.063 * bend,
      0.035 * wind + 0.019 * ripple,
      0.016 * breath,
      -0.42 * bend,
      0.104 * side,
      0.052 * wind,
    );
    tips.set(
      0.038 * side,
      0.022 * wind,
      0.014 * ripple,
      0.074 * bend + 0.03 * voice,
      0.03 * wind,
      0.012 * ripple,
      -0.11 * bend,
      0.025 * ripple,
      0.023 * wind,
    );
    braids.set(
      0.035 * wind - 0.21 * lag,
      0.051 * ripple,
      0.013 * breath,
      0.57 * lag + 0.061 * wind,
      -0.047 * breath,
      0.043 * ripple,
      -0.23 * side,
      0.032 * wind,
      0.029 * ripple,
    );
    hems[0].set(
      -0.29 * fold + 0.034 * wind,
      0.014 * ripple,
      -0.025 * breath,
      0.45 * fold,
      0.023 * wind,
      0.032 * breath,
      -0.18 * fold,
      0.028 * wind,
      0.017 * ripple,
    );
    hems[1].set(
      -0.27 * hem,
      0.032 * wind,
      0.03 * breath,
      -0.34 * hem,
      0.028 * wind,
      0.022 * ripple,
      0.28 * hem,
      0.017 * breath,
      0.017 * ripple,
    );
  };
}
