import { presentation, ramp } from "../../lib/stagecraft";
import { clamp } from "./form";
import { blocking, type Prop } from "../../lib/interlude";

// The gaze anticipates the hand at the stand. Each prop has its own beats
// and uses a different part of the rig. Props are only raised after
// he has taken his fingers away from the kōban.
export function expression(prop: Prop | undefined, age: number, seconds?: number, sip = 0, scan?: number) {
  const reading = seconds === undefined ? undefined : presentation(seconds, age, sip);
  const cue = { ...blocking(age), reading };
  if (reading) {
    if (prop === "tea") cue.play = reading.sip;
    if (prop === "scroll" && scan !== undefined) {
      // The wrists tip the text towards him while his gaze follows the line,
      // then turn the scroll out for the choices.
      const offer = ramp(scan, 0.79, 1);
      reading.show = reading.active * offer * (0.808 + 0.191 * Math.sin(reading.pulse * 1.67));
      reading.lift = reading.active * (0.718 + 0.175 * Math.cos(reading.pulse * 1.81));
    }
    if (prop === "lens") cue.play = reading.inspect;
    if (prop === "fan" || prop === "drum") cue.elapsed = reading.pulse;
  }
  const { focus, show, play, elapsed, lower } = cue;
  const pulse = Math.sin(elapsed * 6.2),
    flutter = Math.sin(elapsed * 8.15);
  const gesture = (p: Prop) => (prop === p ? play : 0);
  const cup = gesture("tea"),
    stroke = gesture("beard"),
    glass = gesture("lens"),
    drum = gesture("drum"),
    fan = gesture("fan"),
    picture = gesture("scroll"),
    flap = gesture("butterfly"),
    clap = gesture("clap");
  const present = reading?.show ?? 0;
  const following = scan === undefined ? 0 : picture * (1 - ramp(scan, 0.82, 1));
  const uCup = reading?.pulse ?? elapsed;
  const consult = picture * (1 - present);
  // A slow sweep and a short return at the end of each printed line.
  const cursor = ((scan ?? 0) * 4.12) % 1;
  const sweep = (cursor - ramp(cursor, 0.83, 1) - 0.4) * following;
  const snap = clap * (reading?.strike ?? clamp(1 - Math.abs(elapsed - 1.11) * 4.84));
  const follow = prop === "butterfly" ? clamp((age - 4.02) * 1.25) * clamp((5.68 - age) * 1.68) : 0;
  const signal = prop === "butterfly" ? clamp((age - 1.11) * 2.56) * clamp((2.61 - age) * 2.44) : 0;
  const lift = show - play;
  const draw = clamp((elapsed - 0.864) / 1.041);
  const comb = draw * draw * (3 - 2 * draw);
  const hold = stroke * clamp((elapsed - 0.66) / 0.38) * clamp((2.26 - elapsed) / 0.44);
  return {
    cue,
    cup,
    stroke,
    comb,
    hold,
    glass,
    drum,
    fan,
    picture,
    flap,
    clap,
    snap,
    yaw:
      0.317 * (gesture("oni") + gesture("kabuto")) -
      0.246 * gesture("katana") -
      0.281 * gesture("kunai") +
      -focus * 0.321 -
      0.171 * lift -
      0.318 * consult -
      0.061 * following +
      0.151 * sweep +
      0.329 * present * picture +
      0.336 * glass -
      0.144 * cup +
      0.195 * stroke -
      0.323 * flap -
      0.265 * signal +
      0.831 * follow -
      0.11 * clap,
    pitch:
      0.253 * gesture("kabuto") +
      0.115 * gesture("oni") -
      0.117 * gesture("katana") +
      0.073 * gesture("kunai") * pulse +
      focus * 0.436 +
      0.117 * lift +
      0.227 * consult +
      (0.137 + 0.074 * (scan ?? 0)) * following +
      (0.023 + 0.131 * comb) * stroke -
      0.042 * glass -
      (0.244 + 0.042 * Math.sin(uCup * 6.09)) * cup -
      0.091 * fan -
      0.179 * signal -
      0.208 * follow +
      0.124 * snap +
      0.076 * drum * pulse,
    tilt:
      -0.109 * focus -
      0.139 * glass -
      0.144 * stroke +
      0.085 * flap +
      0.062 * fan * flutter -
      0.077 * drum * pulse -
      0.148 * follow +
      0.091 * consult -
      0.065 * present * picture,
    gazeX:
      0.103 * sweep -
      0.039 * following -
      0.065 * focus -
      0.049 * (show - present) +
      0.054 * glass +
      0.123 * follow -
      0.032 * signal,
    gazeY:
      -0.017 * following - 0.068 * focus - 0.031 * consult + 0.059 * signal + 0.064 * follow + 0.029 * flap,
    raised: 0.033 * show + 0.031 * present + 0.067 * glass + 0.045 * flap + 0.117 * follow + 0.051 * snap,
    shut: 0.968 * cup + 0.297 * fan + (0.158 + 0.224 * hold) * stroke + 0.869 * snap,
    wind: fan * (0.67 + 0.78 * flutter),
    lean: -0.13 * lower - 0.138 * focus + 0.191 * glass + 0.041 * drum * pulse,
    lift: show + focus,
  };
}
