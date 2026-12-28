import * as T from "three";
import { geometry, turn } from "./form";
import type { Box } from "../../lib/placement";
export const rimUnit = ({ w, h }: Box) => Math.max(2.2, Math.min(w / 52, h / 19, 6));
// A chrysanthemum rosette in chased brass. One die for every fastener,
// from the large corners to the small studs along both mouldings.
function casting() {
  const vertices: number[] = [],
    triangles: number[] = [],
    tints: number[] = [];
  const steps = 48;
  for (const [j, [radius, relief, tint]] of [
    [0.078, 0.58, 0xffddb5],
    [0.22, 0.47, 0xe7a244],
    [0.26, 0.34, 0x681b10],
    [0.67, 0.43, 0xffc963],
    [0.79, 0.32, 0xc17a22],
    [0.81, 0.16, 0x491e17],
    [0.956, 0.23, 0xffbf55],
    [1, 0, 0x8c400f],
  ].entries()) {
    const c = new T.Color(tint);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * turn,
        petal = Math.sin(6 * a) ** 2;
      const r = radius * (j === 3 || j === 4 ? 0.73 + 0.27 * petal : 1);
      vertices.push(r * Math.cos(a), r * Math.sin(a), relief * (j === 3 ? 0.16 + 0.84 * petal : 1));
      const k = j === 3 ? 0.2 + 0.8 * petal : 1;
      tints.push(k * c.r, k * c.g, k * c.b);
      const now = j * steps + i,
        next = j * steps + ((i + 1) % steps);
      if (j) triangles.push(now - steps, now, next, next, next - steps, now - steps);
      else if (i > 0 && i < steps - 1) triangles.push(0, now, next);
    }
  }
  return geometry(vertices, triangles, tints);
}
export function studs(root: T.Object3D, doors: Box[]) {
  const matrices: T.Matrix4[] = [];
  const button = new T.Object3D();
  for (const rect of doors) {
    const { x, y, w, h } = rect;
    const r = rimUnit(rect);
    const pin = (a: number, b: number, z: number, size: number) => {
      button.position.set(x + a, -y - b, z * r);
      button.scale.setScalar(size * r);
      button.updateMatrix();
      matrices.push(button.matrix.clone());
    };
    for (const near of [true, false]) {
      const row = near ? 1.98 * r : h - 1.98 * r;
      for (const edge of [1.98 * r, w - 1.98 * r]) pin(edge, row, 1.67, 0.884);
      const count = Math.floor(w / Math.max(20, 5.6 * r));
      for (let i = 1; i < count; i++) pin((w * i) / count, near ? 0.931 * r : h - 0.931 * r, 1.404, 0.318);
    }
  }
  if (!matrices.length) return;
  const pins = new T.InstancedMesh(
    casting(),
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 54, specular: 0xfcc369 }),
    matrices.length,
  );
  matrices.forEach((v, i) => pins.setMatrixAt(i, v));
  pins.name = "Rosaces en laiton";
  root.add(pins);
}
