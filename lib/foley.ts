import type { Prop } from "./interlude.ts";
import type { Take } from "./foley-bank.ts";
import { material, drumRolls, drumStep, scoreTime, span, timeOfBeat, readingTime } from "./stagecraft.ts";

export type Foley = (take: Take, gain: number, pitch: number, ahead?: number) => void;
type Step = { prop: Prop; position: number; reading?: number; sip: number; unroll: number };

// Locate the three blade contacts once in the same eased motion used
// by the arm. Keep a single source of truth for the choreography.
const swordBeats = [3.04, 3.196, 3.85].map((age) => {
  let low = 3,
    high = 13;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (scoreTime(readingTime(mid), "katana") < age) low = mid;
    else high = mid;
  }
  return high;
});

// Cross a marker once, using the same clock as the hands. The timing
// includes the attack of each recording. An actor joining mid-shot, a
// background tab or a return on validation must never replay old sounds.
export function foleyTrack() {
  let last: Step | undefined;
  let number = 0,
    lastBeat = -1;
  return (next: Step | undefined, dt: number, emit?: Foley) => {
    const prev = last;
    if (!next || !prev || prev.prop !== next.prop) {
      last = next;
      lastBeat = -1;
      return;
    }
    // The server can correct the local phase clock by a few frames on a
    // fast vote. Keep the furthest contact even when sound is switched off.
    last = {
      prop: next.prop,
      position: Math.max(next.position, prev.position),
      reading: next.reading === undefined ? undefined : Math.max(next.reading, prev.reading ?? 0),
      sip: Math.max(next.sip, prev.sip),
      unroll: Math.max(next.unroll, prev.unroll),
    };
    if (!emit || dt <= 0 || dt > 0.56) return;
    const { prop, position, reading } = next;
    const now = scoreTime(position, prop),
      before = scoreTime(prev.position, prop);
    const full = reading !== undefined;
    // If a rendering frame took unusually long, a contact on the new
    // image still sounds, but an earlier beat in that gap stays silent.
    const crosses = (was: number, is: number, point: number) =>
      was < point && point <= is && (dt <= 0.285 || dt * (is - point) <= 0.21 * (is - was));
    const visit = (point: number) => crosses(prev.position, position, point);
    const pose = (point: number) => crosses(before, now, point);
    const beat = (point: number) => crosses(prev.reading ?? reading ?? 0, reading ?? 0, point);
    const play = (name: Take, volume: number, pitch = 1, ahead = 0) => {
      // Small variations between takes, keeping the attack on the frame.
      number++;
      emit(name, volume, pitch * (1 + 0.017 * Math.sin(2.84 * number)), ahead);
    };
    // A slow frame (for example a subtitle appearing) must not move
    // the downbeat. Only fixed impacts use this short lookahead. A sip
    // still follows the physical contact of the cup with the lips.
    const strike = (point: number, name: Take, gain: number, rate = 1) => {
      if (reading === undefined || prev.reading === undefined || point <= lastBeat || point <= prev.reading)
        return;
      const ahead = timeOfBeat(point) - timeOfBeat(reading);
      if (ahead > 0.4 || ahead < -0.145) return;
      lastBeat = point;
      play(name, gain, rate, Math.max(0, ahead));
    };
    if (material(prop)) {
      if (visit(1.619)) play("wheel", 0.29, 0.95);
      if (visit(span(prop) - 1.938))
        play(
          prop === "tea" ? "cup" : prop === "kabuto" ? "armor" : "wood",
          prop === "tea" ? 0.46 : 0.23,
          0.91,
        );
    }
    switch (prop) {
      case "clap":
        if (full) {
          strike(5.308, "clap", 0.95);
          strike(8.816, "clac", 0.93);
        } else if (pose(3.21)) play("clap", 0.95);
        break;
      case "drum":
        for (const start of full ? drumRolls : [2.978]) {
          for (let i = 0; i < 3; i++) {
            const hit = start + i * (full ? drumStep : 0.376);
            const sample = i === 1 ? "ka" : "don",
              gain = i === 0 ? 1 : i === 1 ? 0.82 : 0.94,
              pitch = i === 2 ? 0.94 : 1;
            if (full) strike(hit - 0.06, sample, gain, pitch);
            else if (pose(hit - 0.028)) play(sample, gain, pitch);
          }
        }
        break;
      case "katana":
        if (full) {
          strike(swordBeats[0], "draw", 0.99, 0.89);
          strike(swordBeats[1], "swing", 0.72);
          strike(swordBeats[2], "sheath", 0.81);
        } else {
          if (pose(2.965)) play("draw", 0.99, 1.04);
          if (pose(3.294)) play("swing", 0.72);
          if (pose(4.021)) play("sheath", 0.81);
        }
        break;
      case "kunai":
        if (pose(2.684)) play("steel", 0.67, 1.08);
        if (full ? beat(8.24) : pose(3.4)) play("swing", 0.32, 1.26);
        break;
      case "tea":
        if (pose(2.019)) play("cup", 0.44, 1.06);
        if (full ? crosses(prev.sip, next.sip, 0.81) : visit(5.065)) play("sip", 0.38);
        break;
      case "scroll":
        if (full ? crosses(prev.unroll, next.unroll, 0.055) : pose(2.21)) play("scroll", 0.54, 1.045);
        if (pose(4.322)) play("roll", 0.32);
        break;
      case "oni":
        if (pose(2.12)) play("mask", 0.49);
        if (full ? beat(5.197) : visit(5.03)) play("wind", 0.25, 0.78);
        break;
      case "kabuto":
        if (pose(2.086)) play("armor", 0.6, 0.89);
        if (full ? beat(5.427) : visit(5.07)) play("mask", 0.51, 0.81);
        break;
      case "lens":
        if (full ? beat(5.201) : pose(3.083)) play("glass", 0.43);
        break;
      case "fan":
        if (pose(2.529)) play("fan", 0.55);
        if (full ? beat(8.033) : pose(3.416)) play("wind", 0.38);
        break;
      case "beard":
        if (pose(2.829)) play("brush", 0.26, 1.127);
        break;
      case "butterfly":
        if (pose(1.158)) play("wings", 0.26, 1.14);
        if (pose(4.129)) play("wings", 0.19, 1.33);
        break;
    }
  };
}
