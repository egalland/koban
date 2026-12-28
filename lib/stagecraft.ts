import { duration, type Prop } from "./interlude.ts";
export type Tool = Exclude<Prop, "beard" | "butterfly">;
export const material = (key?: Prop): key is Tool => !!key && key !== "beard" && key !== "butterfly";

// Distances use the character's space. Marks on the floor are independent
// of the camera, so a change of framing never displaces a planted foot.
export const tableX = -5.55,
  tableZ = 0.135,
  surface = -4.53,
  dock = 0.98;
export const half = duration * 0.5;
// Return along the original curve. The central flourish can move more
// quickly than the steps, but contact and release still get their frames.
export function finishStep(age: number, dt: number) {
  if (age < 1.894) return age <= dt * 1.76 ? duration : age - dt * 1.76;
  return Math.min(duration, age + dt * (1.884 + 1.53 * bridge(age, 1.975, 2.77, 4.412, 5.344)));
}
const limit = (v: number) => Math.max(0, Math.min(1, v));
export function ramp(x: number, a: number, b: number) {
  const u = limit((x - a) / (b - a));
  return u * u * u * (10 + u * (6 * u - 15));
}
export function bridge(x: number, a: number, b: number, c: number, d: number) {
  return ramp(x, a, b) * (1 - ramp(x, c, d));
}
export const slot: Record<Tool, number> = {
  oni: -0.287,
  tea: 0.729,
  katana: 1.393,
  kunai: 1.928,
  lens: 2.464,
  clap: 3.114,
  drum: 3.815,
  scroll: 4.513,
  fan: 5.086,
  kabuto: -1.172,
};
// A dedicated break in the ring gives the helmet enough headroom.
export const nearestTurn = (key: Tool) => Math.atan2(Math.sin(dock - slot[key]), Math.cos(dock - slot[key]));
export function wheelAt(key: Tool, age: number) {
  const t = Math.min(age, duration - age);
  const motion = ramp(t, 0.012, 1.377);
  return nearestTurn(key) * motion + Math.sin(motion * Math.PI * 2) * 0.018;
}

export type Steps = ReturnType<typeof trip>;
export function trip(prop: Prop | undefined, age: number, withCoin: boolean) {
  const t = prop ? Math.max(0, Math.min(age, duration - age)) : 0;
  const physical = material(prop);
  const helmet = prop === "kabuto",
    mask = prop === "oni";
  const tool = physical ? prop : undefined;
  const heavy = helmet || mask;
  const visit = physical || withCoin;
  const contact = physical ? 1.907 : 1.172;
  const approach = age < half;
  const stride = visit ? (helmet ? 1.512 : mask ? 1.17 : physical ? 1.052 : 1.12) : 0;
  const depart = physical ? 2.024 : 1.346;
  // The outside sandal leads. His hips lean over the support leg
  // before each toe lifts. The inner leg closes the stance a beat later.
  const out = ramp(t, 0.104, 0.678) - ramp(t, depart + 0.375, depart + 0.965);
  const follow = ramp(t, 0.528, 1.064) - ramp(t, depart - 0.048, depart + 0.542);
  const lead = out * stride,
    trail = follow * stride;
  const riseL = Math.sin(Math.PI * out),
    riseR = Math.sin(Math.PI * follow);
  const settle = visit ? bridge(t, 0.2, 0.827, depart + 0.038, depart + 0.683) : 0;
  const feet = visit ? bridge(t, 0.006, 0.42, depart + 0.673, depart + 1.12) : 0;
  const pivot = physical ? helmAngle(prop) * bridge(t, 0.224, 1.611, 2.056, 2.944) : 0;
  const coin = withCoin ? bridge(t, 0.025, 0.902, 1.106, 1.764) : 0;
  const angle = pivot - (physical ? 0.103 : 0.351) * coin;
  const weight = visit
    ? 0.165 * bridge(t, 0.018, 0.232, 0.235, 0.514) -
      0.117 * bridge(t, 0.508, 0.745, 0.756, 1.076) -
      0.077 * bridge(t, depart - 0.132, depart + 0.014, depart + 0.127, depart + 0.35) +
      0.134 * bridge(t, depart + 0.348, depart + 0.535, depart + 0.623, depart + 1)
    : 0;
  const pick = physical ? ramp(t, withCoin ? 1.09 : 0.41, 1.753) : 0;
  const reach = physical ? ramp(t, 0.062, withCoin ? 0.904 : 1.329) : coin;
  const closed = physical ? ramp(t, 1.726, contact) : 0;
  const lift = physical ? ramp(t, contact, 2.891) : 0;
  const stoop = physical ? bridge(t, 0.279, 1.562, 1.978, 2.772) : 0;
  const watch = physical || withCoin ? bridge(t, 0, 0.485, depart - 0.22, depart + 0.681) : 0;
  const bend = stoop * (helmet ? 0.141 : mask ? 0.221 : prop === "tea" ? 0.328 : 0.29) + 0.103 * coin;
  const slant = stoop * (helmet ? 0.113 : 0.119) + 0.078 * coin;
  const bodyX = -0.516 * lead - 0.484 * trail + weight - 0.106 * stoop;
  const bodyZ = settle * 0.096 + 0.082 * stoop;
  const bounce = (riseL + riseR) * (visit ? 0.136 : 0);
  const frame = prop && visit ? bridge(t, 0.016, 0.735, 2.321, 3.184) : 0;
  const scene = prop && visit ? ramp(t, 0.025, 0.837) : 0;
  const carry = physical ? ramp(t, 1.894, 2.521) : 0;
  return {
    tool,
    heavy,
    age,
    t,
    approach,
    out,
    follow,
    lead,
    trail,
    riseL: visit ? riseL : 0,
    riseR: visit ? riseR : 0,
    turn: angle,
    settle,
    feet,
    watch,
    coin,
    bend,
    slant,
    bounce,
    bodyX,
    bodyZ,
    reach,
    pick,
    closed,
    lift,
    carry,
    stoop,
    frame,
    scene,
    contact,
  };
}
function helmAngle(p: Tool) {
  return p === "kabuto" ? -0.659 : p === "oni" ? -0.464 : -0.343;
}
