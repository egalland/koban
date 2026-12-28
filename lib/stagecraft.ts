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
// Physical props add a push on the rim, then a short pause for the audience.
// The score of facial expressions and secondary cloth motion uses its old
// time scale. Reaching and turning run on elapsed seconds.
export const turnBeat = 1.6,
  presentBeat = 0.8;
export const pickupAt = 1.907 + turnBeat;
export const span = (prop?: Prop) => duration + (material(prop) ? turnBeat + presentBeat : 0);
export const limit = (v: number) => Math.max(0, Math.min(1, v));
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
const shortest = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const nearestTurn = (key: Tool, from = 0) => shortest(dock - slot[key] - from);
export const startPush = 1.551,
  endPush = 2.075,
  stopWheel = 2.982;
export const rim = 3.025,
  railLevel = surface + 0.087;
const effort = (delta: number) => 0.231 + 0.218 * (1 - ramp(Math.abs(delta), 0.167, 1.874));
const handPhase = (t: number) => limit((t - startPush) / (endPush - startPush));
function progress(t: number, delta: number) {
  const travel = effort(delta);
  if (t <= endPush) return travel * handPhase(t) ** 2;
  // Freewheel with matched release velocity. Friction arrests the
  // platter at the chosen station, long before the hand takes the object.
  const v = (2 * travel * (stopWheel - endPush)) / (endPush - startPush);
  const x = limit((t - endPush) / (stopWheel - endPush));
  return travel + (1 - travel) * x * x * (3 - 2 * x) + v * x * (1 - x) * (1 - x);
}
export function wheelAt(key: Tool, elapsed: number, from = 0) {
  return from + nearestTurn(key, from) * progress(elapsed, nearestTurn(key, from));
}
export function wheelStroke(key: Tool | undefined, elapsed: number, from: number) {
  const delta = key ? nearestTurn(key, from) : 0;
  const arc = delta * effort(delta);
  const pushed = progress(elapsed, delta) * delta;
  const held = !!key && Math.abs(delta) > 0.001;
  const contact = held ? bridge(elapsed, 1.361, startPush, endPush, 2.224) : 0;
  const u = handPhase(elapsed);
  const release = Math.min(0.132, Math.max(0, elapsed - endPush));
  const glide = ((2 * arc) / (endPush - startPush)) * release * (1 - release / 0.264);
  // One particular point on the gold ring travels with the palm. He
  // releases it tangentially and the empty hand clears the rail.
  const angle = 1.077 + arc * (u * u - 0.5) + glide;
  const lean = held ? bridge(elapsed, 1.086, 1.572, 2.132, 2.872) : 0;
  return {
    angle,
    rotation: shortest(from + pushed),
    contact,
    lean,
    delta,
    along: lean * (u * u - 0.5) * arc,
  };
}
export function scoreTime(elapsed: number, prop?: Prop) {
  if (!material(prop)) return elapsed;
  return (
    elapsed - Math.min(turnBeat, Math.max(0, elapsed - 1.15)) - presentBeat * limit((elapsed - 4.36) / 2.12)
  );
}
// Inverse for baking the same gestures in the illustrated fallback.
// The stationary beat at 1.15 s is reserved for pushing the rail.
export function elapsedAt(age: number, prop: Prop) {
  if (!material(prop) || age < 1.15) return age;
  return age + turnBeat + presentBeat * limit((age - 2.76) / 1.32);
}
// Clock for the twelve seconds of reflection. Ease from a brisk approach
// into the presentation, then back to the normal return. Only the blocking
// follows this clock. Facial acting, the cloth and prop beats run in real time.
function changeSpeed(t: number, start: number, end: number) {
  const d = Math.max(0, t - start);
  const width = end - start;
  return d < width ? (d * d) / (2 * width) : d - width / 2;
}
// The long take accelerates twice. Its inverse lets the audio thread
// place impacts between animation frames at the very same tempo.
const turnAt = 3.85,
  exitAt = 8.62,
  turnRate = 1.402,
  exitRate = 1.802;
const exitBeat = turnAt + (exitAt - turnAt) * turnRate;
export function readingBeat(t: number) {
  return t <= turnAt
    ? t
    : t <= exitAt
      ? turnAt + (t - turnAt) * turnRate
      : exitBeat + (t - exitAt) * exitRate;
}
export function timeOfBeat(beat: number) {
  return beat <= turnAt
    ? beat
    : beat <= exitBeat
      ? turnAt + (beat - turnAt) / turnRate
      : exitAt + (beat - exitBeat) / exitRate;
}
export function readingTime(seconds: number) {
  return (
    1.24 * seconds - 1.055 * changeSpeed(seconds, 3.47, 4.14) + 0.935 * changeSpeed(seconds, 11.52, 12.58)
  );
}
// Two distinct gestures as he reads: inspect, then turn the object towards
// the players. The envelope also closes on a shortened return during suspense.
export function presentation(seconds: number, age: number, sip: number) {
  const active = bridge(age, 2.46, 2.947, 4.2, 4.675);
  const show = bridge(seconds, 4.6, 5.85, 6.37, 7.59) + bridge(seconds, 7.94, 8.97, 10.77, 11.99);
  const lift = bridge(seconds, 3.42, 4.62, 5.43, 6.65) + bridge(seconds, 7.31, 8.55, 9.77, 11.18);
  const inspect = bridge(seconds, 4.17, 5.27, 6.39, 7.26) + bridge(seconds, 8.07, 8.97, 10.41, 11.67);
  const hit = (at: number) => {
    const t = seconds - at;
    return bridge(t, -1.381, -0.839, -0.165, 0) + 0.174 * bridge(t, 0, 0.084, 0.108, 0.261);
  };
  return {
    active,
    show: active * show,
    lift: active * lift,
    inspect: active * inspect,
    sip: active * sip,
    wear: active * bridge(seconds, 4.62, 5.752, 7.248, 8.62),
    helmet: active * bridge(seconds, 4.53, 5.87, 10.34, 11.84),
    slate: active * (hit(5.43) + hit(8.92)),
    strike: active * Math.max(0, 1 - 4.84 * Math.min(Math.abs(seconds - 5.43), Math.abs(seconds - 8.92))),
    pulse: seconds - 3.49,
  };
}
export function finishStep(elapsed: number, dt: number, prop?: Prop) {
  const last = span(prop);
  if (elapsed < (material(prop) ? 1.466 : 1.894)) return elapsed <= dt * 1.76 ? last : elapsed - dt * 1.76;
  if (material(prop)) {
    // If interrupted during the push, stop at the dock and withdraw
    // along the outgoing reach. Never rewind a spinning tray.
    if (elapsed < pickupAt) {
      const at = elapsed + dt * 1.886;
      return at >= pickupAt ? last - 1.907 : at;
    }
    return Math.min(last, elapsed + dt * (2.08 + 2.118 * bridge(elapsed, 3.6, 4.721, 6.52, 7.603)));
  }
  return Math.min(last, elapsed + dt * (1.884 + 1.53 * bridge(elapsed, 1.975, 2.77, 4.412, 5.344)));
}
// The silk binding, edge and scabbard use the same reference distances.
// Use physical age, including during an accelerated return at the gong.
export const bladeLength = 2.822,
  guard = 0.595,
  bend = 0.192,
  drawAngle = -1.279;
export function swordFrame(age: number, reading: boolean) {
  const pull = reading ? bridge(age, 3.022, 3.185, 3.751, 3.946) : bridge(age, 2.941, 3.29, 3.95, 4.299);
  // Only rotate the steel after the tip clears the mouth. On the way
  // back the sword first settles in the line of the scabbard.
  const raise = reading ? bridge(age, 3.185, 3.333, 3.616, 3.751) : bridge(age, 3.29, 3.53, 3.71, 3.95);
  return {
    pull,
    raise,
    x: -0.702 - 1.718 * pull,
    y: -1.797 - 0.296 * pull,
    z: 2.044,
    mouthX: bend * pull * pull,
    mouthY: guard + (bladeLength + 0.193) * pull,
    tangent: -Math.atan2(2 * bend * pull, bladeLength),
  };
}
// A short spin and an answer, each coming to rest between strikes.
// The sound follows the two pellets as they hit opposite skins.
export const drumRolls = [4.62, 8.52] as const;
export const drumStep = 0.545;
export function drumMotion(age: number, reading?: number) {
  const sec = reading ?? age;
  const dt = reading === undefined ? 0.376 : drumStep;
  const start = reading === undefined ? 2.978 : sec < 7 ? drumRolls[0] : drumRolls[1];
  const beat = (sec - start) / dt;
  return { spin: Math.PI * beat + 0.924, strength: bridge(beat, -0.95, -0.2, 2.21, 2.94) };
}
// The pivot is fixed to the painted board. Locate the fingers *on* the
// moving bar, including its little rebound immediately after contact.
export const slateHinge = { x: -0.509, y: 0.284, halfHeight: 0.086 };
export function slateFrame(elapsed: number, opening?: number) {
  const angle =
    opening !== undefined
      ? 0.666 * opening
      : 0.666 * ramp(elapsed, 0.672, 0.883) * (1 - ramp(elapsed, 1.008, 1.11)) +
        0.14 * bridge(elapsed, 1.11, 1.188, 1.19, 1.431);
  const reach = 0.91;
  const { x, y, halfHeight } = slateHinge;
  return {
    angle,
    gripX: 0.434 + x + reach * Math.cos(angle) - halfHeight * Math.sin(angle),
    gripY: 0.278 + y + reach * Math.sin(angle) + halfHeight * Math.cos(angle),
    gripZ: 0.009,
  };
}
// The cloth, the roller and the supporting palm share exactly the same
// hinge, including the small rotation caused by pulling on the tassel.
export function scrollFrame(lift: number, play: number, pulse: number, unroll = 1) {
  const f = limit((lift - 0.59) * 1.295 + 0.52 * play) * (0.32 + 0.68 * unroll);
  const open = 0.109 + 0.891 * f * f * (3 - 2 * f);
  const height = 1.836 * open,
    top = 0.064 + height * 0.495;
  const tilt = 0.064 * Math.sin(pulse * 3.462 - 0.62) * open;
  const bottom = 0.092 * Math.sin(pulse * 3.462) * open;
  const centre = 0.694,
    width = 1.386;
  const end = 0.589 * width;
  return {
    open,
    height,
    top,
    tilt,
    bottom,
    centre,
    width,
    gripX: centre + end * Math.cos(tilt),
    gripY: top - height + end * Math.sin(tilt),
    gripZ: bottom + 0.039,
  };
}
// The previous station is the new starting point, even when a visitor
// goes from a prop to a reaction, an idle pose, and another prop.
export function carousel() {
  let base = 0,
    current = 0,
    last: Tool | undefined,
    clock = 0;
  return (prop: Prop | undefined, elapsed: number, coin: boolean) => {
    const key = material(prop) ? prop : undefined;
    if (last !== key || (elapsed < 0.14 && clock > 1.55)) base = current;
    last = key;
    clock = elapsed;
    const move = trip(prop, elapsed, coin, base);
    current = move.wheel.rotation;
    return move;
  };
}
export type Steps = ReturnType<typeof trip>;
export function trip(prop: Prop | undefined, elapsed: number, withCoin: boolean, from = 0) {
  const age = scoreTime(elapsed, prop);
  const t = prop ? Math.max(0, Math.min(age, duration - age)) : 0;
  const physical = material(prop);
  const helmet = prop === "kabuto",
    mask = prop === "oni";
  const tool = physical ? prop : undefined;
  const heavy = helmet || mask;
  const wheel = wheelStroke(tool, elapsed, from);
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
  const angle = pivot - (physical ? 0.103 : 0.351) * coin - 0.199 * wheel.lean - 0.187 * wheel.along;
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
  const bend =
    0.121 * wheel.lean +
    stoop * (helmet ? 0.141 : mask ? 0.221 : prop === "tea" ? 0.328 : 0.29) +
    0.103 * coin;
  const slant = 0.012 * wheel.lean + stoop * (helmet ? 0.113 : 0.119) + 0.078 * coin;
  const bodyX = 0.564 * wheel.lean - 0.516 * lead - 0.484 * trail + weight - 0.106 * stoop;
  const bodyZ = -0.423 * wheel.along + 0.197 * wheel.lean + settle * 0.096 + coin * 0.298 + 0.082 * stoop;
  const bounce = (riseL + riseR) * (visit ? 0.136 : 0);
  const frame = prop && visit ? bridge(t, 0.016, 0.735, 2.321, 3.184) : 0;
  const scene = prop && visit ? ramp(t, 0.025, 0.837) : 0;
  const carry = physical ? ramp(t, 1.894, 2.521) : 0;
  return {
    tool,
    elapsed,
    wheel,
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
