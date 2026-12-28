import { closingAct, isEnding, curtainTime } from "./hosting.ts";
import type { Curtain, Finale } from "./curtain.ts";
const near = (t: number) => Math.max(0, Math.min(1, t));
export const ease = (t: number) => near(t) ** 2 * (3 - 2 * near(t));
const interval = (t: number, a: number, b: number, c: number, d: number) =>
  ease((t - a) / (b - a)) * ease((d - t) / (d - c));
// Authored beats relative to the impact on the heaviest tray.
// Time, chin pitch, left-right cant, brow, closed lids, smile, hands,
// left palm, waist bow, weight transfer and depth of the knee bend.
type Key = [number, number, number, number, number, number, number, number, number, number, number];
const rest = (at: number): Key => [at, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const clips: Record<string, Key[]> = {
  lifeline: [
    rest(-0.28),
    [0.115, -0.24, -0.11, 1.3, 0, -0.8, 0.72, 0.44, -0.13, -0.54, 0.48],
    [0.532, 0.138, 0.152, 0.912, 0.11, -0.42, 1.01, 0.71, 0.12, -0.53, 0.81],
    [0.996, 0.115, 0.113, 0.72, 0.13, 0.04, 0.983, 0.74, 0.096, -0.46, 0.63],
    [1.435, -0.107, -0.047, 0.31, 0.89, 0.34, 0.65, 0.41, -0.09, 0.119, 0.253],
    [1.826, 0.029, -0.014, 0.24, 0.31, 0.61, 0.41, 0.154, 0, 0.131, 0.13],
    rest(2.495),
  ],
  victory: [
    rest(-0.22),
    [0.163, 0.151, -0.0, 0.13, 0.44, 0.354, 0.373, 0.31, 0.053, 0.281, 0.52],
    [0.476, -0.236, 0.131, 1.124, 0.02, 0.99, 0.972, 1.042, -0.205, -0.43, -0.391],
    [0.861, -0.133, 0.075, 0.72, 0.412, 0.93, 0.935, 0.958, -0.139, -0.421, 0.148],
    [1.217, -0.159, 0.066, 0.551, 0.181, 0.928, 0.733, 0.636, -0.136, -0.064, -0.096],
    [1.649, 0.125, -0.04, 0.26, 0.447, 0.64, 0.59, 0.409, 0.179, 0.31, 0.27],
    [1.993, -0.06, -0.116, 0.44, 0, 0.69, 0.38, 0.28, 0.018, 0.273, 0.041],
    rest(2.74),
  ],
  salute: [
    rest(-0.263),
    [0.11, -0.119, -0.12, 0.96, 0.04, 0.615, 0.54, 0.32, -0.082, 0.418, 0.01],
    [0.551, 0.011, -0.014, 0.28, 0.093, 0.691, 0.617, 0.62, 0.034, 0.06, 0.053],
    [1.037, 0.234, -0.113, 0.069, 0.986, 0.557, 0.438, 0.482, 0.398, 0, 0.489],
    [1.368, 0.242, -0.1, 0.053, 0.97, 0.43, 0.383, 0.411, 0.409, 0, 0.477],
    [1.954, -0.103, -0.041, 0.318, 0.04, 0.781, 0.44, 0.27, -0.031, -0.385, 0.117],
    rest(2.713),
  ],
  count: [
    rest(-0.24),
    [0.15, 0.042, -0.212, 1.112, 0, -0.32, 0.851, 0.04, 0.042, -0.78, 0.41],
    [0.561, 0.124, -0.18, 0.762, 0.025, -0.091, 0.983, 0.213, 0.129, -0.91, 0.73],
    [0.816, 0.157, 0.102, 0.41, 0.21, -0.218, 0.851, 0.309, 0.142, 0.4, 0.42],
    [1.268, -0.099, 0.185, 0.891, 0.021, 0.368, 0.63, 0.694, -0.021, 0.651, 0.151],
    [1.72, 0.017, 0.127, 0.211, 0.426, 0.417, 0.542, 0.642, 0, 0.424, 0.151],
    rest(2.37),
  ],
  balance: [
    rest(-0.24),
    [0.29, 0.103, -0.239, 0.761, 0.077, 0.287, 0.924, 0.27, 0.06, -0.71, 0.33],
    [0.72, 0.056, 0.182, 0.643, 0.086, 0.338, 0.432, 0.891, 0.026, 0.642, 0.303],
    [1.146, -0.071, -0.042, 0.617, 0, 0.463, 0.744, 0.746, 0, 0.072, 0.076],
    [1.469, -0.089, 0.041, 0.836, 0, 0.647, 0.853, 0.848, -0.056, -0.097, 0.142],
    [1.81, 0.046, -0.091, 0.377, 0.221, 0.651, 0.561, 0.566, 0.047, 0, 0.474],
    rest(2.442),
  ],
  pain: [
    rest(-0.236),
    [0.123, -0.223, 0.131, 1.216, 0, -0.91, 0.26, 0.61, -0.17, 0.576, 0.329],
    [0.438, 0.168, -0.157, -0.51, 1.18, -0.939, 0.42, 0.932, 0.24, -0.421, 1],
    [0.881, 0.147, -0.228, -0.49, 0.768, -0.791, 0.342, 0.89, 0.186, -0.552, 0.74],
    [1.327, 0.037, -0.146, 0.23, 0.572, -0.473, 0.251, 0.671, 0.123, -0.21, 0.48],
    [1.874, -0.018, 0.128, 0.75, 0.03, -0.138, 0.29, 0.477, 0.02, 0.487, 0.17],
    rest(2.51),
  ],
  search: [
    rest(-0.26),
    [0.193, -0.16, -0.042, 1.28, 0, -0.819, 0.823, 0.92, -0.086, 0.008, 0.328],
    [0.629, 0.212, 0.109, 0.835, 0.016, -0.855, 0.467, 0.334, 0.196, 0.74, 0.89],
    [1.049, 0.239, -0.159, 0.597, 0.101, -0.916, 0.311, 0.339, 0.244, -0.664, 0.929],
    [1.547, 0.095, -0.17, 0.517, 0.65, -0.719, 0.419, 0.377, 0.138, -0.481, 0.479],
    [1.979, -0.071, 0.058, 0.776, 0.098, -0.423, 0.668, 0.637, -0.036, 0, 0.267],
    rest(2.722),
  ],
  relief: [
    rest(-0.279),
    [0.182, 0.116, 0.133, 0.743, 0.168, -0.236, 0.319, 0.121, 0.156, 0.661, 0.52],
    [0.626, -0.188, -0.161, 0.242, 0.908, 0.471, 0.263, 0.645, -0.094, -0.483, 0.111],
    [1.21, 0.088, 0.024, 0.195, 0.721, 0.338, 0.247, 0.601, 0.087, -0.241, 0.417],
    [1.645, -0.08, 0.157, 0.653, 0.062, 0.741, 0.325, 0.31, 0.008, 0.479, 0.278],
    rest(2.334),
  ],
};
export const choreography: Record<Finale, string> = {
  last: "lifeline",
  guard: "lifeline",
  clean: "victory",
  chain: "salute",
  escape: "count",
  half: "balance",
  heavy: "pain",
  saved: "relief",
  bust: "search",
  tardy: "count",
  duet: "salute",
  team: "salute",
  snatch: "relief",
  win: "salute",
  double: "victory",
  jackpot: "victory",
};
const blank = {
  pitch: 0,
  tilt: 0,
  brow: 0,
  blink: 0,
  smile: 0,
  right: 0,
  left: 0,
  bow: 0,
  weight: 0,
  bend: 0,
  aim: 0,
  below: 0,
  open: 0,
  spread: 0,
  shock: 0,
  active: 0,
  wink: 0,
  turn: 0,
  step: 0,
};
export type Act = typeof blank;
// Resolve the film's beats against this room's real trays and occupied
// seats. Eyes lead the shoulders. The shared variant changes the salute
// and timing without rolling any dice during rendering.
export function performanceAt(cue: Curtain | undefined, age: number, answer = 0.5): Act {
  if (!cue || age < 0 || age > 8.53) return blank;
  if (isEnding(cue)) return closingAct(cue, age, answer);
  const { kind, impact, focus, players, variant, amplitude } = cue;
  const dt = age - impact;
  const t = relativeTime(cue, age);
  const clip = clips[choreography[kind]];
  if (t > clip.at(-1)![0]) return blank;
  let j = 0;
  while (j + 2 < clip.length && t > clip[j + 1][0]) j++;
  const a = clip[j],
    b = clip[j + 1],
    u = ease((t - a[0]) / (b[0] - a[0]));
  const v = (index: number) => amplitude * (a[index] + (b[index] - a[index]) * u);
  const active = interval(age, 0, 0.157, impact + 1.822, impact + 2.617);
  const lookDown = interval(age, 0, 0.179, impact + 0.46, impact + 1.12);
  const side = variant % 2 === 0 ? -1 : 1;
  const searching = kind === "bust" || kind === "tardy";
  const second = variant >= 2;
  const glance = searching ? 0.82 * Math.sin(dt * 5.236) : 2 * answer - 1;
  const track = 2 * focus - 1;
  let gaze = track + (glance - track) * ease((dt - 0.077) / 0.486);
  let eyes = players[0] ?? 0;
  for (let i = 1; i < Math.min(3, players.length); i++) {
    eyes += ((players[i] ?? 0) - eyes) * ease((t - 0.97 - 0.461 * (i - 1)) / 0.352);
  }
  if (players.length > 3) eyes += (players.at(-1)! - eyes) * ease((t - 1.865) / 0.269);
  gaze += (eyes - gaze) * ease((dt - (searching ? 1.12 : 0.557)) / 0.662);
  const shock = interval(t, -0.072, 0.106, 0.188, 0.441);
  const glee =
    kind === "win" || kind === "clean" || kind === "jackpot" || kind === "chain" || kind === "double";
  const stance = glee || players.length > 1;
  const timing = stance ? interval(t, 0.036, 0.544, 1.524, 2.4) : 0;
  const wink = glee && second ? interval(t, 1.706, 1.824, 1.865, 2.01) : 0;
  const wave = kind === "half" || kind === "escape" || searching;
  const h = v(6),
    l = v(7);
  const spring = kind === "jackpot" ? 1.21 : 1;
  return {
    pitch: v(1),
    tilt: v(2) * side,
    brow: v(3),
    blink: near(v(4)),
    smile: v(5),
    right: wave && second ? l : h,
    left: wave && second ? h : l,
    bow: v(8) * spring,
    weight: v(9) * side,
    bend: v(10) * spring,
    aim: gaze * active,
    below: lookDown,
    active,
    wink,
    open: Math.max(0, h + l) * 0.44,
    spread: wave || glee ? 0.858 * Math.max(h, l) : 0.073 * (h + l),
    shock: shock * amplitude,
    turn: active * side * (second ? 0.107 : 0.055) + 0.121 * gaze * active,
    step: timing * side,
  };
}
export const cast: Finale[] = [
  "last",
  "clean",
  "duet",
  "escape",
  "half",
  "heavy",
  "bust",
  "saved",
  "guard",
  "chain",
  "tardy",
  "team",
  "snatch",
  "win",
  "double",
  "jackpot",
];
export const beats = [0.04, 0.186, 0.344, 0.536, 0.717, 0.929, 1.146, 1.487, 1.794, 2.104];
export const closingBeats = [0.087, 0.371, 0.641, 0.904, 1.43, 2.276, 2.893, 3.551, 4.677, 5.63];
export function sampledCurtain(cue: Curtain, age: number, pose: number) {
  const elapsed = relativeTime(cue, age);
  const end = !!isEnding(cue);
  const frames = end ? closingBeats : beats;
  if (elapsed < -0.07 || elapsed > (end ? 6.664 : 2.265)) return;
  const at = cast.indexOf(cue.kind);
  if (at < 0) return;
  if (pose > 1 && elapsed > 0.282 && elapsed < 1.494) return at * 12 + (pose === 2 || pose === 3 ? 11 : 10);
  let i = 0;
  while (i < frames.length - 1 && elapsed > (frames[i] + frames[i + 1]) * 0.5) i++;
  return at * 12 + i;
}
// Additional hand beats share the body's clock. They end before the clip
// does, leaving the wrist free for the next answer or a spoken aside.
const accents: Record<Finale, [number, number, number, number]> = {
  last: [-0.04, 0.345, 1.114, 1.61],
  guard: [0.08, 0.46, 1.175, 1.76],
  clean: [0.073, 0.466, 0.884, 1.489],
  chain: [-0.046, 0.363, 1.139, 1.884],
  half: [0.021, 0.319, 1.445, 2.053],
  heavy: [0.021, 0.428, 1.083, 1.664],
  bust: [0.187, 0.558, 1.466, 1.957],
  saved: [0.071, 0.562, 1.388, 1.928],
  escape: [0.015, 0.412, 0.914, 1.485],
  tardy: [0.104, 0.545, 1.374, 1.946],
  duet: [0.082, 0.503, 1.615, 2.121],
  team: [0.048, 0.394, 1.755, 2.252],
  snatch: [0.124, 0.564, 1.307, 1.779],
  win: [0.046, 0.461, 1.585, 2.168],
  double: [0.033, 0.379, 1.132, 1.642],
  jackpot: [0.126, 0.475, 1.144, 1.742],
};
export function flourishAt(cue: Curtain | undefined, age: number) {
  if (!cue || age < 0 || age > 4) return;
  const t = relativeTime(cue, age);
  const [a, b, c, d] = accents[cue.kind];
  const strength = interval(t, a, b, c, d);
  if (strength <= 0) return;
  return {
    kind: cue.kind,
    strength,
    sweep: ease((t - b) / (c - b)),
    beat: t,
    side: cue.variant % 2 ? 1 : -1,
  };
}
export function relativeTime(cue: Curtain, age: number) {
  return curtainTime(cue, age);
}
