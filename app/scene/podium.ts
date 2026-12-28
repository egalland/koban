import * as T from "three";
import { group, batch, studio, turn } from "./form";
import { floor } from "./hakama";
// Plateau tournant. Son bord est assez bas pour laisser les sandales visibles.
export function dais(root: T.Object3D) {
  const { disk, hoop, box, ball } = studio();
  const deck = group(root, 0, floor - 0.018, 0);
  const gold = "+#cf8d33";
  disk(deck, "~#20161a", 0, -0.214, 0, 3.54, 3.48, 0.29, 112);
  disk(deck, "~#8c2217", 0, -0.118, 0, 3.61, 3.65, 0.18, 112);
  disk(deck, "*#392323", 0, -0.024, 0, 3.635, 3.63, 0.045, 112);
  for (const [rad, h, wire] of [
    [3.52, -0.303, 0.032],
    [3.64, -0.176, 0.025],
    [3.616, -0.024, 0.029],
    [3.38, -0.005, 0.014],
    [3.31, -0.004, 0.012],
    [2.91, -0.007, 0.019],
  ])
    hoop(deck, gold, 0, h, 0, rad, wire, 104).rotation.x = Math.PI / 2;
  for (let i = 0; i < 36; i++) {
    const step = group(deck);
    step.rotation.y = (i * turn) / 36;
    box(step, gold, 0, 0.001, 3.1, 0.066, 0.015, 0.057).rotation.y = Math.PI / 4;
    if (i % 3 === 0) ball(step, gold, 0, -0.106, 3.635, 0.051, 0.041, 0.039, 10);
  }
  for (const side of [-1, 1]) {
    const shadow = group(deck, 1.12 * side, 0.001, side === 1 ? 0.06 : 0.51);
    shadow.rotation.y = 0.35 * side;
    ball(shadow, "=#1b1013", 0, 0, 0, 0.555, 0.025, 1.023, 36);
  }
  batch(deck);
  return deck;
}
