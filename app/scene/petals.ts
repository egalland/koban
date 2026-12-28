import * as T from "three";
import { geometry } from "./form";
import { bridge } from "../../lib/stagecraft";
import type { Curtain } from "../../lib/curtain";
import { isEnding, curtainTime } from "../../lib/hosting";

// Creased, notched petals cut from gold leaf. Keep a clear opening in
// front of the face. The paper is one shared draw for the whole shower.
export function petals(parent: T.Object3D) {
  const vertices = [
    0, 0, 0.033, 0, -0.139, 0, -0.081, -0.037, -0.008, -0.086, 0.084, 0.013, -0.052, 0.124, 0.022, 0, 0.076,
    0.031, 0.052, 0.124, 0.022, 0.086, 0.084, 0.013, 0.081, -0.037, -0.008,
  ];
  const colors: number[] = [],
    triangles: number[] = [];
  for (const [i, c] of [
    0xffab22, 0xab4311, 0xe27513, 0xffd856, 0xfff2a1, 0xffcd39, 0xffeaae, 0xe89110, 0xcf620d,
  ].entries()) {
    colors.push(...new T.Color(c).toArray());
    if (i) triangles.push(0, i, i === 8 ? 1 : i + 1);
  }
  const geo = geometry(vertices, triangles, colors);
  const count = 51;
  const paper = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    count,
  );
  parent.add(paper);
  paper.frustumCulled = false;
  paper.instanceMatrix.setUsage(T.DynamicDrawUsage);
  paper.visible = false;
  const pose = new T.Object3D();
  const gold = new T.Color(0xfffcdd),
    warm = new T.Color(0xffb489),
    maple = new T.Color(0xfa5327);
  const random = (i: number, seed: number) => {
    const a = Math.sin(i * 139.31 + seed * 79.316) * 9763.184;
    return a - Math.floor(a);
  };
  const leaves = Array.from({ length: count }, (_, i) => ({
    side: i % 2 ? -1 : 1,
    delay: random(i, 2),
    sideways: random(i, 17),
    start: random(i, 9),
    flutter: random(i, 87),
  }));
  return (cue: Curtain | undefined, age: number) => {
    const mood = isEnding(cue);
    const t = cue ? curtainTime(cue, age) : -1;
    const good = mood === "win";
    paper.visible = !!mood && t > 0.154 && t < 7.4;
    if (!paper.visible) return;
    const jackpot = cue?.kind === "jackpot";
    let k = 0;
    for (const [i, l] of leaves.entries()) {
      if (i >= (good ? (jackpot ? 51 : 34) : 7)) break;
      const { side, delay, sideways, start, flutter } = l;
      const u = t - 0.163 - delay * (good ? 0.724 : 2.41) - (i > 34 ? 2.989 : 0);
      if (u <= 0) continue;
      const travel = u * (0.84 + 0.37 * flutter);
      const y = good ? -3.167 + travel * (7.961 + 1.836 * start - 3.414 * travel) : 2.657 - 2.389 * travel;
      if (y < -5.429 || y > 3.619) continue;
      const sweep = Math.sin(travel * 4.449 + i) * (0.16 + 0.245 * start);
      const x = good ? 1.26 + sideways * 1.099 + u * (1.124 * start - 0.281) : 1.763 + sideways * 2.091;
      pose.position.set(side * (x + sweep), y, -0.832 + 0.91 * start + (i % 6 === 1 ? 1.57 : 0));
      pose.rotation.set(
        3.721 * travel + start,
        flutter * 6.28 + u * (5.131 + 4.676 * start),
        3.699 * i + u * (3.772 + 2.067 * sideways),
      );
      pose.scale.setScalar(
        (good ? 0.594 + 0.571 * start : 1.04 + 0.27 * start) * bridge(u, 0, 0.175, 2.59, 3.719),
      );
      pose.updateMatrix();
      paper.setMatrixAt(k, pose.matrix);
      paper.setColorAt(k, good ? (i % 5 === 1 ? warm : gold) : maple);
      k++;
    }
    paper.count = k;
    paper.instanceMatrix.needsUpdate = true;
    if (paper.instanceColor) paper.instanceColor.needsUpdate = true;
  };
}
