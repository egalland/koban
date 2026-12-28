import type { Performance } from "./lines.ts";

export type Stage = {
  phase: string;
  quiet: boolean;
  talking: boolean;
  mood: number;
  acting?: Performance;
  piles?: readonly number[];
  verdict?: number;
  tossId?: number;
};

const bound = (s: number) => Math.min(1, Math.max(0, s));
const smooth = (s: number) => bound(s) ** 2 * (3 - 2 * bound(s));
const windowed = (t: number, a: number, b: number, c: number, d: number) =>
  smooth((t - a) / (b - a)) * smooth((d - t) / (d - c));

// Exact damped spring with zero-order hold over a frame. Its lag depends on
// elapsed time and the weight of the object, not the display refresh rate.
export function spring(frequency: number, damping: number) {
  let x = 0,
    v = 0,
    initial = true;
  const w = Math.PI * 2 * frequency;
  const decay = w * damping;
  const wd = w * Math.sqrt(1 - damping * damping);
  return (goal: number, dt: number, reset = false) => {
    if (initial || reset || dt > 0.32) {
      initial = false;
      x = goal;
      v = 0;
      return x;
    }
    const relative = x - goal;
    const c = Math.cos(dt * wd);
    const s = Math.sin(dt * wd) / wd;
    const e = Math.exp(-decay * dt);
    x = goal + e * ((c + decay * s) * relative + s * v);
    v = e * ((c - decay * s) * v - w * w * s * relative);
    return x;
  };
}

// A wind-up, free flight under constant gravity, then a soft catch.
// Keep this independent of speech so a phase change cannot strand a coin.
export function toss(elapsed: number) {
  const u = bound((elapsed - 0.374) / 0.758);
  const height = 4 * u * (1 - u);
  const wind = windowed(elapsed, 0, 0.219, 0.238, 0.388);
  const snap = windowed(elapsed, 0.272, 0.421, 0.457, 0.696);
  const catchDown = windowed(elapsed, 1.094, 1.24, 1.247, 1.53);
  const rebound = windowed(elapsed, 1.27, 1.478, 1.49, 1.83);
  return {
    height,
    turns: u > 0 && u < 1 ? u : 0,
    open: windowed(elapsed, 0.302, 0.473, 1.04, 1.185),
    wrist: -wind * 0.17 + snap * 0.203 - 0.195 * catchDown + 0.044 * rebound,
    grip: -wind * 0.095 + snap * 0.084 - 0.069 * catchDown + 0.029 * rebound,
    attention: windowed(elapsed, 0.025, 0.32, 1.15, 1.654),
  };
}

export function gestures() {
  let phase = "",
    start = 0,
    previous = 0,
    launch = -30,
    next = 4,
    rollAt = -30,
    rollNext = 2.2;
  let cue = "",
    token = 0,
    n = 0,
    pointUntil = -10,
    target = 0.5,
    nearby = -10;
  let prior: readonly number[] | undefined;
  let handled = 0,
    lastSpoken = -20;
  const follow = spring(2.42, 0.84);
  const raise = spring(2.32, 0.81);
  const sway = spring(1.59, 0.66);
  const focus = spring(2.54, 0.78);
  const move = spring(2.24, 0.74);
  const direct = (now: number, direction: number, duration: number) => {
    target = bound(direction);
    pointUntil = now + duration;
  };
  return (time: number, state: Stage) => {
    const { phase: current, quiet, talking, piles, verdict } = state;
    const dt = Math.max(0, time - previous);
    const reset = quiet || dt > 1.5;
    if (quiet) handled = state.tossId || 0;
    previous = time;
    if (talking) lastSpoken = time;
    const a = quiet ? undefined : state.acting;
    if (phase !== current || reset) {
      phase = current;
      start = time;
      pointUntil = -10;
      nearby = -10;
      prior = piles;
      if (reset) {
        launch = -30;
        rollAt = -30;
      }
      if (time - launch > 1.8)
        next = time + (phase === "welcome" || phase === "lobby" ? 2.18 : phase === "bet" ? 1.03 : 5.9);
      rollNext = time + 1.232;
    }
    const age = time - start;
    const fresh = a?.act !== cue || (a?.progress ?? 0) + 0.33 < token;
    cue = a?.act || "";
    token = a?.progress || 0;
    const inPlay = phase === "bet" || phase === "theme" || phase === "think";
    const canToss =
      phase === "welcome" || phase === "lobby" || phase === "bet" || (phase === "end" && state.mood > 0);
    if (!quiet) {
      if (a?.target !== undefined) direct(time, a.target, 0.55);
      else if (cue === "aside" && time <= pointUntil) pointUntil = time + 0.26;
      else if (cue === "question" && token < 0.372) direct(time, 0.923, 0.173);
      else if (cue === "secret" || cue === "cough" || cue === "sigh" || cue === "laugh") pointUntil = -10;
      else if (!talking && age > 0.23 && age < 1.53 && verdict !== undefined) direct(time, verdict, 0.31);
      else if (!talking && phase === "theme" && age > 0.64 && age < 2.66)
        direct(time, smooth((age - 1.22) / 1.08), 0.19);
      else if (!talking && phase === "think" && age > 0.54 && age < 1.63) direct(time, 0.86, 0.27);
      else if (!talking && phase === "bet" && piles && prior && time - nearby > 0.88) {
        const index = piles.findIndex((v, i) => v > (prior?.[i] ?? v));
        if (index !== -1) {
          nearby = time;
          direct(time, index / Math.max(1, piles.length - 1), 0.83);
        }
      }
      // Nothing in these cues has access to the solution before the reveal.
      const invitation = cue === "coin" && fresh && phase !== "suspense";
      const wait = time >= next && canToss && time - lastSpoken > 1 && time > pointUntil + 0.57;
      const requested = (phase === "welcome" || phase === "lobby") && (state.tossId || 0) !== handled;
      if (
        (requested && time - launch > 1.76) ||
        ((invitation || wait) && time - launch > 4.9 && time - nearby > 1.02)
      ) {
        handled = state.tossId || 0;
        launch = time;
        pointUntil = -10;
        n++;
        next = time + 10.52 + 2.54 * Math.sin(n * 2.37);
        rollNext = time + 3.527;
      }
      if (
        time > rollNext &&
        time - launch > 1.91 &&
        (!canToss || time < next - 1.38) &&
        cue !== "cough" &&
        phase !== "suspense"
      ) {
        rollAt = time;
        rollNext = time + 5.9 + 1.19 * Math.sin(time * 0.49);
      }
    }
    prior = piles;
    const flight = toss(quiet ? -30 : time - launch);
    const rotate = quiet || time - launch < 1.86 ? 0 : windowed(time - rollAt, 0, 0.55, 0.72, 1.469);
    const roll = rotate * (0.76 + 0.24 * Math.cos((time - rollAt) * 5.82));
    const indicating = !quiet && time < pointUntil && !flight.attention && cue !== "cough";
    const point = bound(raise(+indicating, dt, reset));
    const aim = bound(follow(target, dt, reset));
    const glance = focus(quiet ? 0 : flight.attention + 0.61 * roll, dt, reset);
    const look = move(quiet ? 0 : indicating ? 1 : inPlay && phase === "bet" ? 0.14 : 0, dt, reset);
    const lean = sway(quiet ? 0 : point * (0.63 + 0.37 * aim) - glance * 0.59, dt, reset);
    return { flight, tossAge: time - launch, roll, point, aim, glance, look, lean };
  };
}

// Les cases proviennent du même modèle vu par une caméra orthographique.
// 20 images à 12 Hz pour le lancer, puis quatre directions de trois poses
// de bouche, une transition du bras et deux inclinaisons de la pièce.
export function sampledGesture(
  movement: ReturnType<ReturnType<typeof gestures>>,
  mouth: number,
  talking: boolean,
) {
  if (movement.tossAge >= 0 && movement.tossAge < 20 / 12) return Math.floor(movement.tossAge * 12);
  if (movement.point > 0.57) {
    const lips = mouth <= 1 ? 0 : mouth === 2 || mouth === 3 ? 2 : 1;
    return 20 + 3 * Math.round(3 * movement.aim) + lips;
  }
  if (movement.point > 0.19) return 32;
  if (!talking && movement.roll > 0.18) return movement.roll > 0.49 ? 34 : 33;
  return undefined;
}
