import * as T from "three";
import { group, batch } from "./form";
import { katana, kunai, lacqueredSaya } from "./blades";
import { kabuto, oni } from "./headgear";
import { insect } from "./swallowtail";
import { drum, slate } from "./beats";
import { loupe } from "./optics";
import { tea } from "./matcha";
import { fan, kakemono } from "./paperwork";
import { sideTable, radiusAt, upAt } from "./tansu";
import type { Cue } from "./regalia";
import type { Fabrics } from "./tailor";
import { blocking, type Prop } from "../../lib/interlude";
import { slot, surface, tableX, tableZ, type Tool, type Steps } from "../../lib/stagecraft";
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const home: Record<Tool, T.Vector3> = {
  katana: v(-0.409, -0.476, -0.039),
  kunai: v(-0.157, 0.466, 0.084),
  tea: v(0.118, 0.015, -0.144),
  fan: v(-0.054, -0.119, -0.016),
  lens: v(-0.072, 0, 0),
  drum: v(-0.072, 0, 0),
  scroll: v(-0.092, 0, -0.076),
  clap: v(-0.171, -0.105, -0.048),
  kabuto: v(),
  oni: v(),
};
const make = { katana, kunai, tea, fan, lens: loupe, scroll: kakemono, drum, clap: slate };
const idle = blocking(0);
// One mesh per item. Nodes never change parent or size, even midway
// through an interrupted lift. All grip positions are in stage space.
export function accessories(actor: T.Group, kit: Fabrics) {
  const table = sideTable(actor);
  const wingRoot = group(actor);
  const fly = insect(wingRoot);
  const items = (Object.keys(slot) as Tool[]).map((key) => {
    const node = group(actor);
    node.name = key;
    const shape = group(node);
    shape.position.copy(home[key]).negate();
    let pose: (t: number, s: Cue) => void;
    if (key === "kabuto" || key === "oni") {
      const ties = key === "kabuto" ? kabuto(shape, kit) : oni(shape);
      node.scale.setScalar(key === "kabuto" ? 1.083 : 0.99);
      pose = (age, s) => {
        for (const [i, tie] of ties.entries()) {
          tie.rotation.z = 0.194 * Math.sin(5.41 * age + i) * s.show + 0.121 * Math.cos(age * 2.08 + i);
          tie.rotation.x = -0.257 - 0.141 * Math.cos(4.521 * age + i);
        }
      };
    } else pose = make[key](shape);
    if (key === "clap") node.scale.setScalar(1.4);
    const sheath = key === "katana" ? lacqueredSaya(node) : undefined;
    pose(0, idle);
    batch(node);
    return { key, node, pose, sheath };
  });
  let active: Tool | undefined;
  function lay(m: Steps, prop: Prop | undefined, time: number) {
    const { tool } = m;
    const rotation = m.wheel.rotation;
    table.wheel.rotation.y = rotation;
    wingRoot.visible = prop === "butterfly";

    let chosen: (typeof items)[number] | undefined;
    for (const entry of items) {
      const { node, key, pose } = entry;
      const a = slot[key] + rotation,
        r = radiusAt[key];
      const x = tableX + r * Math.sin(a),
        z = tableZ + r * Math.cos(a);
      node.position.set(x, surface + upAt[key], z);
      node.rotation.set(0, key === "kabuto" ? rotation - 0.107 : a, 0);
      if (key === "clap") node.translateX(-0.434 * node.scale.x);
      if (key === "katana") node.rotateX(0.092);
      if (tool === key) chosen = entry;
      else if (key === active || key === "tea" || key === "kabuto" || key === "oni")
        pose(key === "tea" ? time : 0.33 * time, idle);
    }
    active = tool;
    return chosen;
  }
  return { items, table, lay, fly };
}
