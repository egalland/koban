import type { Piece, Point } from "./types.ts";

type Rest = NonNullable<Piece["heap"]>;
const clamp = (n: number, edge: number) => Math.min(1 - edge, Math.max(edge, n));

// Older clients and rooms may still specify only the target sector.
function sector(slot: number) {
  return { x: 0.16 + (slot % 5) * 0.17, y: 0.3 + Math.floor(slot / 5) * 0.2 };
}

// Settle just the arriving handful. Each trial trades distance to the hand
// against the weight of gold already there. A crowded patch spills outward,
// but later coins can still land on top. Never repack the rest of the pile.
export function handful(
  round: string,
  zone: number,
  floor: Rest[],
  slot: number,
  point?: Point | null,
) {
  const target = point?.zone === "tray" + zone ? point : sector(slot < 0 ? 7 : slot);
  const cx = clamp(target.x, 0.14);
  const cy = clamp(target.y, 0.29);
  let order = floor.reduce((n, coin) => Math.max(n, coin[2] + 1), 0);
  let seed = zone + 1;
  for (let i = 0; i < round.length; i++) seed = Math.imul(seed ^ round.charCodeAt(i), 16777619);
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return (id: number): Rest => {
    seed ^= Math.imul(id + 1, 374761393) ^ Math.imul(order + 1, 668265263);
    const phase = sample() * Math.PI * 2;
    const spread = 0.94 + Math.sqrt(floor.length) * 0.235;
    const gravity = 0.65 + sample() * 0.85;
    let best = Infinity,
      px = cx,
      py = cy;
    for (let i = 0; i < 25; i++) {
      // Sample successive directions at the golden angle, from the exact
      // release point outwards. Ignore the rim instead of snapping to it.
      const a = phase + 2.399963 * i;
      const r = i ? spread * (i - sample()) / 24 : 0;
      const x = cx + Math.cos(a) * r / 5.2;
      const y = cy + Math.sin(a) * r / 6.7;
      if (x < 0.137 || x > 0.863 || y < 0.288 || y > 0.712) continue;
      let cost = gravity * r * r;
      for (const [u, v] of floor) {
        const d2 = ((x - u) * 5.2) ** 2 + ((y - v) * 6.7) ** 2;
        if (d2 < 0.75) {
          cost += (1 - d2 / 0.75) ** 2 + Math.max(0, 1 - d2 * 24);
          // A coin right against a corner should still slip off its neighbour.
          if (d2 < 0.0025) cost += 20;
        }
      }
      if (cost < best) {
        best = cost;
        px = x;
        py = y;
      }
    }
    const coin: Rest = [+px.toFixed(4), +py.toFixed(4), order++];
    floor.push(coin);
    return coin;
  };
}
