import { insect } from "./swallowtail";
import { drum, slate } from "./beats";
import { loupe } from "./optics";
import { tea } from "./matcha";
import * as T from "three";
import { group, batch } from "./form";
import type { Prop } from "../../lib/interlude";
import { seat, pedestal, type Cue } from "./regalia";
import { fan, kakemono } from "./paperwork";
export { seat };

export function accessories(actor: T.Group, grip: T.Group, finger: T.Group) {
  const stand = pedestal(actor);
  const onHand = group(grip);
  onHand.scale.setScalar(1 / grip.scale.x);
  const wingRoot = group(actor);
  const fly = insect(wingRoot);
  const entries = [
    ["tea", tea],
    ["fan", fan],
    ["lens", loupe],
    ["scroll", kakemono],
    ["drum", drum],
    ["clap", slate],
  ] as const;
  const items = entries.map(([key, make]) => {
    const node = group(onHand);
    const animate = make(node);
    batch(node);
    node.visible = false;
    return { key, node, animate };
  });
  wingRoot.visible = false;
  return (prop: Prop | undefined, age: number, s: Cue) => {
    stand.visible = !!prop;
    stand.position.y = seat.y - (1 - s.stand) * 1.691;
    wingRoot.visible = prop === "butterfly";
    if (wingRoot.visible) fly(age, s, finger);
    for (const { node, key, animate } of items) {
      node.visible = key === prop && s.holdingProp;
      if (node.visible) animate(age, s);
    }
  };
}
