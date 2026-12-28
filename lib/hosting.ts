import type { Curtain } from "./curtain.ts";
import type { Act } from "./acting.ts";
import { ramp, bridge } from "./stagecraft.ts";

export const lastBow = 7.49;
export function isEnding(cue?: Curtain) {
  return (
    cue?.outcome ??
    (cue?.kind === "bust" || cue?.kind === "tardy"
      ? "loss"
      : cue?.kind === "win" || cue?.kind === "double" || cue?.kind === "jackpot"
        ? "win"
        : undefined)
  );
}
export function curtainTime(cue: Curtain, age: number) {
  const elapsed = age - cue.impact;
  return elapsed <= 0 ? elapsed : elapsed * (0.948 + (cue.variant % 3) * 0.057);
}
// A few seconds after the impact belong to the presentation of the
// answer, the total and the invitation to play again. The target moves
// from the active trap to the players who made the wager.
export function closingAct(cue: Curtain, age: number, answer: number): Act {
  const t = curtainTime(cue, age);
  const { players, kind, variant } = cue;
  const won = isEnding(cue) === "win",
    double = kind === "double",
    jackpot = kind === "jackpot";
  const active = bridge(age, 0, 0.252, 6.35 + cue.impact, 7.77 + cue.impact);
  const side = variant % 2 ? 1 : -1;
  const beat = bridge(t, -0.12, 0.173, 0.322, 0.633);
  const wind = bridge(t, 0.104, 0.488, 0.748, 1.119);
  const second = bridge(t, 0.692, 1.098, 1.291, 1.697);
  const call = bridge(t, 1.067, 1.682, 1.971, 2.597);
  const bow = bridge(t, 1.97, 2.756, 3.073, 3.846);
  const count = bridge(t, 3.073, 4.17, 4.78, 5.713);
  const thank = bridge(t, 4.904, 5.641, 5.863, 6.671);
  const shame = bridge(t, 0.649, 1.676, 2.872, 3.877);
  const invitation = bridge(t, 3.299, 4.898, 5.552, 6.622);
  const segue = bridge(t, 2.782, 3.514, 4.296, 5.631);
  const stop = bridge(t, -0.107, 0.018, 0.036, 0.158);
  const peak = jackpot ? 1.328 : double ? 1.094 : 1;
  const raised = won ? peak * (0.867 * wind + (double ? 0.871 : 0.317) * second + 0.513 * call) : 0.19 * beat;
  const looking = bridge(t, -0.7, -0.053, 0.177, 0.938);
  const down = won ? looking : Math.max(looking, bridge(t, 0.109, 0.627, 1.227, 1.722), 0.86 * shame);
  const pulse = won ? Math.cos(5.557 * t) * wind : Math.sin(7.122 * t) * shame;
  const lead = players[0] ?? 0;
  let seat = lead;
  for (let i = 1; i < Math.min(5, players.length); i++) {
    const look = 1.301 + (i - 1) * 0.84;
    seat += (players[i] - seat) * ramp(t, look, look + 0.481);
  }
  const reply = seat * (1 - ramp(t, 5.144, 6.497));
  const focus = 2 * cue.focus - 1;
  const centre = 2 * answer - 1;
  const trap = focus + (centre - focus) * ramp(t, 0.19, 0.638);
  const aim = (trap + (reply - trap) * ramp(t, won ? 0.483 : 1.04, won ? 1.177 : 1.81)) * active;
  return {
    pitch:
      active *
      (won
        ? 0.106 * beat - 0.184 * raised + 0.283 * bow + 0.153 * thank - 0.074 * count
        : -0.228 * beat + 0.289 * wind + 0.224 * shame + 0.128 * segue - 0.098 * invitation + 0.135 * thank),
    tilt:
      active *
      side *
      (won
        ? -0.132 * wind + 0.127 * call - 0.106 * count + 0.024 * pulse
        : 0.124 * beat - 0.173 * shame + 0.093 * count - 0.049 * pulse),
    blink: Math.min(1, stop + (won ? 0.994 * bow + 0.676 * thank : 0.997 * shame + 0.735 * thank)),
    brow:
      active *
      (won
        ? 0.591 + 0.56 * wind + 0.294 * count - 0.621 * bow
        : 0.211 + 1.191 * beat + 0.487 * wind - 0.856 * shame + 0.57 * invitation),
    smile:
      active *
      (won
        ? 0.987 * ramp(t, 0.041, 0.417) - 0.427 * bow + 0.068 * wind
        : -0.967 * bridge(t, -0.101, 0.15, 2.43, 4.014) + 0.428 * invitation),
    right:
      active *
      (won ? 0.393 + 0.577 * wind + 0.421 * count : 0.397 * beat + 0.212 * shame + 0.264 * invitation),
    left:
      active *
      (won ? 0.381 + 0.584 * wind + 0.448 * count : 0.36 * beat + 0.529 * shame + 0.551 * invitation),
    bow:
      active *
      (won
        ? 0.116 * beat - 0.177 * raised + 0.488 * bow + 0.203 * thank - 0.048 * count
        : -0.134 * beat + 0.32 * wind + 0.328 * shame + 0.053 * invitation + 0.199 * thank),
    weight:
      active *
      side *
      (won
        ? 0.361 * beat - 0.426 * wind + 0.213 * call - 0.147 * count + 0.21 * thank
        : 0.348 * beat + 0.617 * wind - 0.372 * shame + 0.375 * invitation),
    bend:
      active *
      (won
        ? 0.738 * beat - 0.652 * raised + 0.638 * bow + 0.28 * thank
        : 0.238 * beat + 1.14 * wind + 0.709 * shame + 0.19 * thank),
    aim,
    below: down * active,
    active,
    open: active * (won ? 0.422 * raised + 0.279 * call + 0.907 * count : 0.568 * wind + 0.874 * invitation),
    spread: active * (won ? 0.669 * raised + 0.612 * count : 0.167 * wind + 0.286 * invitation),
    shock: won ? beat : 0.997 * beat + 0.554 * wind,
    wink: won ? bridge(t, 4.137, 4.29, 4.36, 4.539) : 0,
    turn:
      active *
      (0.23 * aim +
        side * (won ? -0.119 * raised + 0.139 * count : 0.323 * wind + 0.164 * pulse - 0.211 * invitation)),
    step:
      active * side * (won ? bridge(t, 0.156, 0.651, 3.318, 4.012) : bridge(t, 0.114, 0.682, 2.04, 3.139)),
  };
}

// Wrist tracks are keyed at the centre of the palm, relative to the rib
// cage. Position, pitch, yaw, roll, finger extension and optional contact
// with his forehead all share the same interpolant.
type Mark = [number, number, number, number, number, number, number, number, number?];
const low: Mark = [-0.411, 1.718, -3.269, 1.419, 0.107, -0.477, 0.123, 0.366];
const lift: Mark[] = [
  low,
  [0.113, 1.219, -2.681, 1.875, -0.09, -0.655, 0.062, 0.156],
  [0.636, 2.619, 0.17, 1.584, -0.811, 0.633, 0.31, 0.031],
  [1.046, 2.921, -0.162, 1.386, -0.618, 1.061, 0.581, 0.956],
  [1.641, 2.789, -0.691, 1.894, -0.307, 0.698, 0.772, 0.894],
  [2.326, 0.483, -1.774, 1.362, -0.128, -0.984, 0.183, 0.284],
  [3.176, 0.464, -1.819, 1.345, -0.197, -1.015, 0.198, 0.226],
  [3.929, 1.087, -1.276, 1.829, -0.157, -0.311, 0.41, 0.359],
  [4.625, 2.123, -1.517, 2.46, 0.126, 0.118, 1.131, 0.964],
  [5.179, 2.364, -1.613, 2.149, 0.055, 0.674, 1.126, 0.916],
  [5.621, 0.723, -1.866, 1.53, 0.022, -0.914, 0.27, 0.249],
  [6.104, 0.707, -1.908, 1.489, -0.011, -0.853, 0.262, 0.256],
  [6.862, 1.768, -2.616, 1.577, 0.123, -0.514, 0.236, 0.357],
];
const fall: Mark[] = [
  low,
  [0.106, 1.382, -1.551, 1.979, -0.224, -0.337, 0.168, 0.881],
  [0.644, 1.582, -3.199, 2.561, 0.546, -0.247, 0.381, 0.939],
  [1.131, 1.528, -2.981, 2.243, 0.38, -0.313, 0.614, 0.816],
  [1.697, 1.289, -0.167, 1.605, -0.591, -0.514, 0.23, 0.616, 0.22],
  [2.163, 0.464, 0.243, 1.131, -0.164, -1.315, 0.096, 0.948, 1],
  [2.889, 0.492, 0.241, 1.146, -0.149, -1.276, 0.091, 0.986, 1],
  [3.232, 0.814, 0.252, 1.312, -0.157, -1.205, 0.072, 0.939, 0.706],
  [3.961, 1.397, -1.387, 1.978, -0.573, -0.486, 0.719, 0.723],
  [4.663, 0.793, -2.076, 1.473, -0.112, -0.914, 0.139, 0.352],
  [5.596, 0.814, -2.093, 1.433, -0.153, -0.954, 0.145, 0.286],
  [6.617, 1.869, -2.963, 1.467, 0.144, -0.463, 0.253, 0.401],
];
const appeal: Mark[] = [
  low,
  [0.139, 1.426, -1.371, 1.81, -0.43, -0.312, 0.342, 0.827],
  [0.727, 1.816, -2.947, 2.17, 0.337, -0.284, 0.554, 0.746],
  [1.411, 1.784, -2.36, 1.932, 0.079, -0.616, 1.163, 0.891],
  [2.046, 2.081, -3.224, 1.173, 0.422, -0.522, 0.887, 0.681],
  [3.049, 2.093, -3.271, 1.193, 0.318, -0.587, 0.77, 0.431],
  [3.862, 1.307, -2.43, 1.917, 0.093, -0.648, 0.479, 0.641],
  [4.616, 1.244, -1.636, 2.402, -0.189, -0.182, 1.126, 0.981],
  [5.154, 2.377, -1.73, 2.191, -0.093, 0.372, 1.268, 0.963],
  [5.743, 2.226, -2.289, 1.971, 0.311, 0.319, 1.326, 0.911],
  [6.721, 1.704, -2.975, 1.412, 0.231, -0.366, 0.614, 0.353],
];
export function armBeat(cue: Curtain, age: number, s: -1 | 1) {
  const won = isEnding(cue) === "win",
    lead = s < 0;
  const t = curtainTime(cue, age);
  const keys = won ? lift : lead ? fall : appeal;
  const u = t - (!lead && won ? 0.117 : 0);
  let j = 0;
  while (j + 2 < keys.length && keys[j + 1][0] < u) j++;
  const a = keys[j],
    b = keys[j + 1],
    f = ramp(u, a[0], b[0]);
  const sample = (i: number) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * f;
  const offer = bridge(u, 0.324, 0.941, 1.357, 2.204);
  const clasp = bridge(u, 1.669, 2.433, 3.054, 3.817);
  const double = cue.kind === "double" ? bridge(t, 0.583, 1.01, 1.172, 1.498) : 0;
  const loud = cue.kind === "jackpot";
  const accent = won ? offer * (loud ? 0.29 : -0.162) : 0;
  const scale = bridge(age, 0, 0.627, 6.297 + cue.impact, lastBow + cue.impact);
  return {
    weight: scale,
    x: s * (sample(1) + accent + (won && !lead ? 0.539 * clasp : 0)),
    y:
      sample(2) +
      accent -
      0.762 * double +
      (won && !lead ? -0.371 * clasp - 0.49 * bridge(u, 3.287, 4.451, 5.216, 6.117) : 0),
    z: sample(3) + 0.219 * double,
    pitch: sample(4),
    yaw: s * sample(5),
    roll: -s * sample(6),
    open: sample(7) * (1 - 0.812 * double),
    brow: sample(8),
  };
}
