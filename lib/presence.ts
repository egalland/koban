import type { Stage } from "./gesture.ts";
import type { Mischief } from "./banter.ts";
import { spring } from "./gesture.ts";

const clip = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => clip(x) ** 2 * (3 - 2 * clip(x));
const shape = (t: number, a: number, b: number, c: number, d: number) =>
  ease((t - a) / (b - a)) * ease((d - t) / (d - c));

// Stage time, not the audio clock. The pantomime reads without a voice,
// and survives a bet → suspense transition without a second double take.
export function reaction(kind: Mischief | undefined, t: number) {
  const cue = kind ? shape(t, 0, 0.2, 1.35, 2.1) : 0;
  const startle = shape(t, 0, 0.145, 0.22, 0.59) * cue;
  const second = shape(t, 0.32, 0.6, 0.83, 1.24) * cue;
  const grin = shape(t, 0.33, 0.79, 1.28, 1.95) * cue;
  const punch = shape(t, 0.98, 1.105, 1.13, 1.27) * cue;
  const twice = Math.sin((t - 0.35) * 10.4) * grin;
  const shake = Math.sin((t - 0.24) * 7.57) * second;
  const urgent = kind === "late";
  const bold = kind === "sweep";
  const toAndFro = kind === "shuffle";
  const back = kind === "undo";
  const half = kind === "split";
  const two = kind === "duo";
  return {
    active: cue,
    look: shape(t, 0, 0.09, 0.16, 0.4) * cue,
    shrug: back ? 0.92 * second + 0.23 * grin : 0,
    startle: startle * (urgent ? 1.24 : bold ? 0.97 : 0.52),
    wink: punch * (bold || half || toAndFro ? 0.94 : 0.12),
    grin,
    yaw: back
      ? -0.186 * second + 0.09 * grin
      : toAndFro
        ? 0.27 * shake
        : half
          ? -0.13 * second + 0.212 * grin
          : 0.171 * grin - 0.13 * startle,
    pitch: back
      ? 0.119 * startle - 0.104 * second
      : urgent
        ? -0.31 * startle + 0.138 * second - 0.047 * grin
        : two
          ? 0.128 * twice
          : bold
            ? -0.195 * startle + 0.088 * grin
            : 0.067 * second,
    roll: back
      ? -0.163 * grin
      : half
        ? -0.23 * second + 0.14 * grin
        : toAndFro
          ? 0.08 * shake - 0.116 * grin
          : -0.105 * startle + 0.122 * grin,
    wave: back
      ? -0.389 * second + 0.124 * grin
      : two
        ? twice * 0.72
        : bold
          ? 0.72 * second + 0.3 * grin
          : toAndFro
            ? -0.47 * shake
            : half
              ? 0.56 * second
              : -startle,
    eyebrow: back
      ? 0.68 * second + 0.295 * grin
      : urgent
        ? 1.2 * startle + 0.32 * grin
        : half
          ? 0.9 * second
          : toAndFro
            ? shake * 0.36 + 0.68 * grin
            : 0.78 * grin,
  };
}

export function presence(seed: number) {
  const interest = spring(2.16, 0.85);
  const attention = spring(3.21, 0.86);
  const poise = spring(0.92, 0.62);
  let seen = -1,
    began = -50;
  let kind: Mischief | undefined;
  return (time: number, dt: number, state: Stage, engaged: number) => {
    const { quiet, talking, taunt, phase } = state;
    if (taunt && taunt.at !== seen) {
      seen = taunt.at;
      began = time;
      kind = taunt.kind;
    }
    const age = time - began;
    if (quiet || !taunt || age >= 2.1 || (phase !== "bet" && phase !== "suspense")) kind = undefined;
    const quip = reaction(kind, age);
    const rest = quiet ? 0 : (1 - clip(engaged)) * (1 - quip.active) * (talking ? 0.09 : 1);
    // He occasionally checks the edge of his coin, looks back at the
    // table, then raises one eyebrow. Let his eyes lead his chin.
    const u = time + seed * 12.57;
    const beat = (u + 0.41 * Math.sin(0.861 * u) + 0.42 * Math.sin(0.527 * u)) % 15.41;
    const study = shape(beat, 1.81, 2.07, 2.87, 3.55);
    const tilt = shape(beat, 6.42, 6.985, 7.752, 8.868);
    const settle = shape(beat, 10.22, 10.947, 11.726, 12.855);
    const shift = shape(beat, 13.43, 13.667, 13.91, 14.57);
    const vision = attention((0.92 * study - 0.814 * tilt + 0.62 * shift) * rest, dt, quiet);
    const turn = interest(vision, dt, quiet);
    const easeIn = poise((settle - 0.64 * tilt + 0.476 * study) * rest, dt, quiet);
    const squint = (shape(beat, 3.08, 3.29, 3.42, 4.27) + 0.53 * settle) * rest;
    const slow = quiet ? 0 : Math.sin(2.05 * u + 0.265 * Math.sin(1.13 * u));
    const air = quiet
      ? 0
      : (0.196 + 0.19 * Math.sin(u * 0.642 - 1.3)) * Math.sin(u * 1.958) +
        0.345 * Math.sin(u * 2.849) +
        0.13 * Math.sin(u * 4.183) +
        shape((u + 0.71 * Math.sin(0.69 * u)) % 7.1, 1.57, 2.73, 3.09, 4.69) *
          (1.43 + 0.218 * Math.sin(4.1 * u));
    return { quip, age, vision, turn, easeIn, squint, slow, air };
  };
}

// Timings used by the small, pre-rendered performance on devices without WebGL.
export const roles: Mischief[] = ["sweep", "late", "shuffle", "split", "undo", "duo"];
export const teaseTimes = [0.033, 0.18, 0.313, 0.534, 0.76, 0.922, 1.112, 1.275, 1.531, 1.883];
export function stills() {
  let began = -50,
    seen = -1;
  return (time: number, taunt: Stage["taunt"], speaking: boolean, mouth: number) => {
    if (taunt && taunt.at !== seen) {
      seen = taunt.at;
      began = time;
    }
    const age = time - began;
    if (taunt && age < 2.071) {
      const first = 36 + roles.indexOf(taunt.kind) * 14;
      if (speaking && mouth > 1)
        return first + 10 + (age > 0.75 ? 2 : 0) + (mouth === 2 || mouth === 3 ? 1 : 0);
      let i = 0;
      while (i + 1 < teaseTimes.length && age > (teaseTimes[i] + teaseTimes[i + 1]) * 0.5) i++;
      return first + i;
    }
    if (!speaking) {
      const swing = Math.floor(time * 8) % 70;
      return swing <= 35 ? swing : 70 - swing;
    }
  };
}
