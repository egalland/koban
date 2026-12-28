import { readingTime, finishStep, span, scoreTime, material } from "./stagecraft.ts";
import type { Curtain } from "./curtain.ts";
import type { Taunt } from "./banter.ts";
import {
  duration,
  props,
  programme,
  accessory,
  asideDelay,
  type Interlude,
  type Episode,
  type Prop,
} from "./interlude.ts";
import type { Performance } from "./lines.ts";

export type Carry = { x: number; y: number; amount: number; seat: number };
export type Stage = {
  carrying?: () => readonly Carry[] | undefined;
  phase: string;
  quiet: boolean;
  talking: boolean;
  mood: number;
  acting?: Performance;
  piles?: readonly number[];
  taunt?: Taunt;
  curtain?: Curtain;
  noCoin?: boolean;
  exhibit?: Prop;
  exhibition?: boolean;
  quick?: boolean;
  take?: number;
  verdict?: number;
  tossId?: number;
  sketchId?: number;
  repeatId?: number;
  rehearsal?: boolean;
  onSurprise?: (prop: Prop) => void;
  episode?: Episode;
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

export function gestures(seed = Math.random()) {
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
    watchUntil = -10,
    target = 0.5,
    nearby = -10;
  let returning = false,
    reading = false,
    position = 0,
    repeated = 0,
    sip = 0;
  let prior: readonly number[] | undefined;
  let handled = 0,
    lastSpoken = -20,
    lastChoice = -20,
    surprise = 0,
    commentAt = Infinity,
    began = -50,
    nextSketch = 8;
  let prop: Prop | undefined,
    plan: Interlude | undefined,
    key = "",
    played = "",
    idle = Math.floor(seed * props.length);
  const follow = spring(2.42, 0.84),
    sway = spring(1.59, 0.66),
    focus = spring(2.54, 0.78),
    move = spring(2.24, 0.74);
  const attention = spring(1.934, 0.85),
    chin = spring(1.5, 0.87),
    expectation = spring(1.88, 0.75);
  let carryingSince = -1;
  const watch = (now: number, direction: number, duration: number) => {
    target = bound(direction);
    watchUntil = now + duration;
  };
  return (time: number, state: Stage) => {
    const { phase: current, quiet, talking, piles, verdict, episode } = state;
    const dt = Math.max(0, time - previous);
    const reset = quiet || dt > 1.5;
    previous = time;
    const a = quiet ? undefined : state.acting;
    if (talking) lastSpoken = time;
    const home = current === "welcome" || current === "lobby";
    const lobby = home && !state.noCoin;
    if (!lobby) {
      launch = -50;
      rollAt = -50;
      handled = state.tossId || 0;
    }
    const round = episode?.question && episode.theme ? episode.round + "/" + episode.n : "";
    const inPlay = current === "think" || current === "bet";
    if (key !== round || !inPlay || quiet) repeated = state.repeatId || 0;
    if (key !== round) {
      if (inPlay && prop) prop = undefined;
      key = round;
      plan = episode ? programme(episode) : undefined;
    }
    if (phase !== current || reset) {
      // The suspense already lasts 2.8 seconds. Use that time to clear
      // the table without delaying the doors or starting the next line.
      returning = !!prop && !reset && current === "suspense" && (phase === "bet" || phase === "think");
      if (
        !returning &&
        !home &&
        (phase === "welcome" ||
          phase === "lobby" ||
          current === "suspense" ||
          current === "answer" ||
          current === "end")
      ) {
        prop = undefined;
        commentAt = Infinity;
        began = -50;
      }
      phase = current;
      start = time;
      watchUntil = -10;
      nearby = -10;
      prior = piles;
      if (reset) {
        launch = rollAt = -50;
        // A tab can be suspended during a line. Resume the active gesture
        // instead of marking it as played and losing the object altogether.
        if (prop && inPlay && !quiet && !returning) {
          began += dt;
          if (reading && current === "think" && episode?.elapsed && plan)
            began = Math.min(began, time - episode.elapsed + plan.delay);
        } else prop = undefined;
        commentAt = Infinity;
        if (quiet) {
          handled = state.tossId || 0;
          surprise = state.sketchId || 0;
        }
      }
      if (time - launch > 1.8) next = time + (home ? 2.18 : phase === "bet" ? 9.12 : 5.9);
      if (home) nextSketch = time + 6.53 + seed * 2.2;
      rollNext = time + 1.232;
    }
    const age = time - start;
    const fresh = a?.act !== cue || (a?.progress ?? 0) + 0.33 < token;
    cue = a?.act || "";
    token = a?.progress || 0;
    if (cue === "question" || cue === "choice") lastChoice = time;
    const manual = lobby && (state.tossId || 0) !== handled;
    const special = home && (state.sketchId || 0) !== surprise;
    if (prop) {
      if (returning) position = finishStep(position, dt, prop);
      else position = reading ? readingTime(time - began) : time - began;
      if (position >= span(prop) - 1e-6) {
        prop = undefined;
        returning = false;
      }
    }
    const atRest = time - launch > 1.87 && !prop;
    // Watch the hands on the same board the renderer sees. Alternate between
    // carriers in seating order, never using a name or the correct answer.
    const live =
      !quiet && current === "bet" && !talking && !prop && !state.taunt ? state.carrying?.() : undefined;
    if (!live?.length) carryingSince = -1;
    else if (carryingSince < 0) carryingSince = time;
    const hand = live?.length ? live[Math.floor((time - carryingSince) / 0.938) % live.length] : undefined;
    const held = attention(hand ? 1 : 0, dt, reset);
    const depth = chin(hand ? hand.y : 0, dt, reset);
    const weight = expectation(
      hand ? Math.sqrt(bound(hand.amount)) * 0.79 + (live!.length > 1 ? 0.21 : 0) : 0,
      dt,
      reset,
    );
    if (!quiet) {
      if (a?.target !== undefined) watch(time, a.target, 0.224);
      else if (cue === "secret" || cue === "cough" || cue === "sigh" || cue === "laugh") watchUntil = -10;
      else if (!talking && age > 0.23 && age < 1.53 && verdict !== undefined) watch(time, verdict, 0.31);
      else if (hand) watch(time, hand.x, 0.196);
      else if (!talking && phase === "bet" && piles && prior && time - nearby > 3.1) {
        const index = piles.findIndex((v, i) => v > (prior?.[i] ?? v));
        if (index !== -1) {
          nearby = time;
          watch(time, index / Math.max(1, piles.length - 1), 0.82);
        }
      }
      // Opening the bets early still leaves time to play this question's sketch.
      // Let the last option finish before the tea bowl reaches his mouth.
      const scheduled =
        plan &&
        key !== played &&
        Math.max(age, phase === "think" ? (episode?.elapsed ?? 0) : 0) > plan.delay &&
        !state.taunt &&
        (phase === plan.phase || (phase === "bet" && plan.phase === "think")) &&
        (plan.phase === "think" || plan.prop !== "tea" || time - lastChoice > 0.53);
      const repeat = inPlay && episode && key && (state.repeatId || 0) !== repeated;
      const rehearsal = home && state.rehearsal && cue === "question" && fresh;
      const idleTime = home && !state.exhibition && time >= nextSketch && time - lastSpoken > 0.85;
      if (atRest && !manual && (special || repeat || scheduled || rehearsal || idleTime)) {
        if (repeat) {
          prop = plan?.prop ?? accessory(episode);
          played = key;
          repeated = state.repeatId || 0;
        } else if (scheduled && plan) {
          prop = plan.prop;
          played = key;
        } else if (rehearsal && !special) {
          prop = "scroll";
        } else {
          surprise = state.sketchId || 0;
          prop = state.exhibit ?? props[idle % props.length];
          idle += 5;
        }
        began = time - (state.quick && state.exhibition ? span(prop) - duration + 1.32 : 0);
        reading = inPlay && material(prop) && (repeat ? plan?.phase !== "bet" : plan?.phase === "think");
        if (reading && scheduled && plan && phase === "think" && episode?.elapsed)
          began -= Math.max(0, episode.elapsed - plan.delay);
        position = reading ? readingTime(time - began) : time - began;
        sip = 0;
        commentAt = special ? time + asideDelay(prop) : Infinity;
        nextSketch = time + 21.4 + 5.23 * Math.sin(idle * 1.72);
        next = time + span(prop) + 5.9;
        rollNext = time + span(prop) + 2.4;
      }
      // Only a requested sketch may speak on the home screen. A slow
      // frame or a new scene must not trigger a late or duplicate aside.
      if (time >= commentAt) {
        if (prop && home && time - commentAt < 0.45 && time - lastSpoken > 0.35) state.onSurprise?.(prop);
        commentAt = Infinity;
      }
      // A coin on its stand cannot be flipped. Keep a manual request
      // until the hand has taken it back, even across a voice cue.
      const invitation = lobby && cue === "coin" && fresh;
      const wait =
        !state.taunt &&
        time >= next &&
        time - lastSpoken > 1 &&
        time > watchUntil + 0.57 &&
        lobby &&
        !state.exhibition;
      if (
        lobby &&
        !prop &&
        atRest &&
        (manual || ((invitation || wait) && time - launch > 5 && time - nearby > 1.02))
      ) {
        handled = state.tossId || 0;
        launch = time;
        watchUntil = -10;
        n++;
        next = time + 14.28 + 3.1 * Math.sin(n * 2.37);
        rollNext = time + 3.527;
      }
      if (
        !prop &&
        !state.taunt &&
        time > rollNext &&
        time - launch > 1.91 &&
        cue !== "cough" &&
        phase !== "suspense" &&
        lobby &&
        (!home || time < nextSketch - 1.6) &&
        (!plan || key === played)
      ) {
        rollAt = time;
        rollNext = time + 9.9 + 2.26 * Math.sin(time * 0.49);
      }
    }
    // He can present a steaming bowl while speaking. Save the actual sip
    // for a gap after the options, with enough time before the next cue.
    if (reading && prop === "tea") {
      const elapsed = time - began;
      const drink = !talking && !returning && elapsed > 9.76 && elapsed < 10.92 && time - lastSpoken > 0.13;
      sip = bound(sip + Math.min(dt, 0.1) * (drink ? 1.84 : -2.02));
    }
    prior = piles;
    const flight = toss(!lobby || quiet ? -30 : time - launch);
    const settle = Math.min(prop ? time - began : 10, time - launch);
    const turn = settle < 1.86 ? 1 - smooth(settle / 0.225) : 1;
    const rotate = quiet ? 0 : turn * windowed(time - rollAt, 0, 0.55, 0.72, 1.469);
    const roll = !lobby ? 0 : rotate * (0.76 + 0.24 * Math.cos((time - rollAt) * 5.82));
    const indicating = !quiet && time < watchUntil && !flight.attention && cue !== "cough" && !prop;
    const aim = bound(follow(target, dt, reset));
    const glance = focus(quiet ? 0 : flight.attention + 0.61 * roll, dt, reset);
    const look = move(
      quiet ? 0 : indicating ? (cue === "choice" ? 0.46 : 0.76) : phase === "bet" && !prop ? 0.084 : 0,
      dt,
      reset,
    );
    const lean = sway(quiet ? 0 : look * (0.23 + 0.24 * aim) - glance * 0.59, dt, reset);
    // With reduced motion, show one posed illustration for the entire
    // question instead of the walk, the moving tray and camera changes.
    const still =
      quiet && phase === "think" && plan?.phase === "think" && material(plan.prop) ? plan.prop : undefined;
    return {
      flight,
      held,
      depth,
      weight,
      tossAge: time - launch,
      roll,
      aim,
      glance,
      look,
      lean,
      prop: still ?? prop,
      age: still ? readingTime(9.25) : prop ? position : time - began,
      reading: still ? 9.25 : prop && reading ? time - began : undefined,
      sip: still ? 0 : smooth(sip),
      waiting: !!plan && !quiet && key !== played && inPlay,
    };
  };
}

// Timing table shared with the offline render of the WebGL fallback.
export const approachTimes = [0.168, 0.462, 0.814, 1.173, 1.547, 1.812, 2.025, 2.238, 2.704, 3.126];
export const handTimes = [0.118, 0.286, 0.45, 0.598, 0.74, 0.892, 1.044, 1.209, 1.394, 1.635];
export const sceneTimes = [1.907, 2.116, 2.365, 2.66, 2.955, 3.174, 3.361, 3.846, 4.267, 4.695, 5.121, 5.335];
function nearest(t: number, list: readonly number[]) {
  let i = 0;
  while (i + 1 < list.length && t > (list[i] + list[i + 1]) * 0.5) i++;
  return i;
}

// The first sixteen poses show the tool in action. Four pairs of mouth
// shapes follow its movement so a spoken option never hides it.
export const readingPoses = [
  3.42, 3.76, 4.19, 4.72, 5.32, 5.51, 6.24, 6.88, 7.56, 8.29, 8.81, 9.49, 10.38, 11.27, 11.93, 12.51,
];
export const readingMouths = [4.57, 5.86, 7.51, 9.34];
export function sampledReading(
  movement: ReturnType<ReturnType<typeof gestures>>,
  mouth: number,
  talking: boolean,
) {
  const { age, reading, prop } = movement;
  if (reading === undefined || !material(prop) || age < 4.1 || age > 6.89) return;
  if (talking && mouth > 1 && age > 4.57 && age < 6.5) {
    return readingPoses.length + 2 * nearest(reading, readingMouths) + (mouth === 2 || mouth === 3 ? 1 : 0);
  }
  if (prop === "tea" && reading > 9.82 && reading < 11.62 && movement.sip < 0.24)
    return reading < 10.7 ? 11 : 14;
  return nearest(reading, readingPoses);
}
export function sampledGesture(
  movement: ReturnType<ReturnType<typeof gestures>>,
  mouth: number,
  talking: boolean,
) {
  if (movement.tossAge >= 0 && movement.tossAge < 20 / 12) return Math.floor(movement.tossAge * 12);
  if (movement.prop) {
    const poseAge = scoreTime(movement.age, movement.prop);
    const t = Math.min(poseAge, duration - poseAge);
    if (t < 0.05) return;
    if (t < 1.764) {
      if (material(movement.prop) && movement.age < span(movement.prop) * 0.5)
        return 22 + nearest(movement.age, approachTimes);
      return 22 + nearest(t, handTimes);
    }
    const index = 32 + 14 * props.indexOf(movement.prop);
    if (talking && t > 2.758 && mouth > 1 && movement.prop !== "tea")
      return index + (mouth === 2 || mouth === 3 ? 13 : 12);
    return index + nearest(poseAge, sceneTimes);
  }
  if (!talking && mouth === 0 && movement.roll > 0.18) return movement.roll > 0.49 ? 21 : 20;
  return undefined;
}
