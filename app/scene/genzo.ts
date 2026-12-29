import { petals } from "./petals";
import { isEnding } from "../../lib/hosting";
import { saya } from "./blades";
import { accents } from "./accents";
import { performanceAt, flourishAt } from "../../lib/acting";
import { skeleton } from "./skeleton";
import { tailoring } from "./joints";
import { presence } from "../../lib/presence";
import { spring } from "../../lib/gesture";
import * as T from "three";
import { group, clamp, batch } from "./form";
import { complexion } from "./complexion";
import { eye, mouth } from "./expression";
import { mane } from "./mane";
import { armor } from "./yoroi";
import { drape } from "./drape";
import { carousel, span } from "../../lib/stagecraft";
import { twirl } from "./moustache";
import { grooming } from "./grooming";
import { business } from "./pickup";
import { expression } from "./pantomime";
import { gestures, type Stage } from "../../lib/gesture";
import type { Acting } from "../../lib/lines";
export type Expression = Stage & {
  pose: number;
  tx: number;
  ty: number;
  showAge?: number;
  twirlAge?: number;
  transfer?: number;
  wings?: number;
};
const phonemes = [
  [0.315, 1.086],
  [0.081, 0.991],
  [1.21, 0.95],
  [0.94, 0.681],
  [0.479, 1.173],
  [0.74, 1],
  [0.298, 0.976],
  [0.473, 0.921],
  [0.572, 0.643],
];
// Collapse the static details (e.g. the tassels on the knot, the lacing
// on each shoulder) under their nearest moving joint before batching.
function bind(parent: T.Object3D, bones: Set<T.Object3D>) {
  for (const node of parent.children.slice()) {
    if (!(node instanceof T.Group)) continue;
    bind(node, bones);
    if (bones.has(node)) continue;
    node.updateMatrix();
    for (const child of node.children.slice()) {
      child.applyMatrix4(node.matrix);
      parent.add(child);
    }
    parent.remove(node);
  }
}
export function genzo(p: T.Object3D, compact = false, seed = Math.random(), full = false) {
  const actor = group(p);
  actor.userData.compact = compact;
  const body = group(actor);
  const head = group(body, 0, 0.072, 0.022);
  head.rotation.set(-0.066, 0, 0, "ZXY");
  head.scale.set(1.026, 0.993, 1.012);
  complexion(head);
  const eyes = [eye(head, -1), eye(head, 1)];
  const { cap, falls, brows, breeze, nape, bun, ties, jaw, goatee, whiskers } = mane(head);
  goatee.scale.y = 0.974;
  const lips = mouth(head);
  const {
    kit,
    spreadHands,
    grasp,
    wrist,
    arm,
    tassels,
    fist,
    shoulders,
    throat,
    pose: grip,
    thumb,
    finger,
    metal,
    palm,
    left,
    knuckle,
    thenar,
  } = armor(body);
  const anatomy = tailoring(actor, body, shoulders, kit, full);
  const handle = full ? saya(anatomy.waist) : undefined;
  const gesture = accents(head, arm, wrist, thumb, finger, fist, anatomy.cuff, anatomy.free, spreadHands);
  bind(
    actor,
    new Set([
      ...anatomy.joints,
      ...(handle ? [handle] : []),
      body,
      head,
      arm,
      wrist,
      grip,
      thumb,
      finger,
      metal,
      palm,
      left,
      knuckle,
      thenar,
      fist,
      throat,
      ...shoulders,
      ...tassels,
      ...brows,
      breeze,
      nape,
      cap,
      falls,
      bun,
      ties,
      whiskers,
      jaw,
      goatee,
    ]),
  );
  const hanging = tassels.map((m) => m.rotation.z);
  batch(actor);
  const scatter = petals(actor);
  const styleBeard = grooming();
  const styleTip = twirl();
  const fabric = drape(
    breeze,
    nape,
    falls,
    goatee,
    whiskers,
    ties,
    anatomy.arms[0].fore,
    anatomy.arms[1].fore,
    styleBeard.pose,
    styleTip.pose,
  );
  const rig = skeleton(
    actor,
    body,
    head,
    throat,
    [arm, fist],
    shoulders,
    anatomy.waist,
    anatomy.arms,
    anatomy.legs,
  );
  let perform = gestures(seed);
  const marks = carousel();
  const live = presence(seed),
    knot = spring(1.69, 0.55),
    strand = spring(1.4, 0.62);
  const props = business(
    actor,
    head,
    goatee,
    styleBeard.pose,
    whiskers,
    styleTip.pose,
    {
      arm,
      wrist,
      grip,
      metal,
      thumb,
      finger,
      fist,
      knuckle,
      thenar,
      palm,
      grasp,
      sockets: rig.collars.map((c) => c.socket),
      free: anatomy.free,
      cuff: anatomy.cuff,
    },
    kit,
  );
  const inverse = new T.Quaternion(),
    flightPoint = new T.Vector3();
  const start = new T.Vector3(),
    axis = new T.Quaternion();
  const rotation = new T.Quaternion(),
    spinAxis = new T.Vector3(1, 0.163, 0.294).normalize();
  const elbowDelta = new T.Vector3(),
    restHand = new T.Vector3(),
    restingAngle = new T.Quaternion(),
    handAngle = new T.Quaternion(),
    angles = new T.Euler();
  let handLift = 0,
    take = -1;
  let wasUp = false;
  let now = 0,
    motion = 0,
    height = 0.315,
    width = 1.086,
    cycle = 2.67,
    blinking = -1,
    focus = 0,
    cover = 0,
    mirth = 0,
    effort = 0,
    showCoin = 0,
    emphasis = 0,
    listen = 0,
    oldPhase = "",
    age = 0;
  const run = (time: number, state: Expression) => {
    const reset =
      !now || time < now || time - now > 0.46 || !!(state.exhibition && (state.take ?? -1) !== take);
    const dt = Math.min(0.09, Math.max(0, time - now));
    now = time;
    if (state.exhibition && (state.take ?? -1) !== take) {
      take = state.take ?? -1;
      perform = gestures(seed);
      oldPhase = "";
      wasUp = false;
    }
    if (state.phase !== oldPhase) {
      age = time;
      oldPhase = state.phase;
    }
    const { quiet, talking, pose, tx, ty, mood } = state;
    const lobby = (state.phase === "lobby" || state.phase === "welcome") && !state.noCoin;
    const cueActive = !quiet && (state.phase === "answer" || state.phase === "end");
    const ending = cueActive && isEnding(state.curtain) ? state.curtain : undefined;
    scatter(ending, time - age);
    const scripted = performanceAt(cueActive ? state.curtain : undefined, time - age, state.verdict);
    const movement = perform(time, state);
    const { flight, aim, roll, glance, look, held, depth, weight } = movement;
    const showAge = state.showAge ?? movement.age;
    const prop =
      state.showAge === undefined ? movement.prop : showAge < span(state.exhibit) ? state.exhibit : undefined;
    // The wrist and hips respond to the weight while the eyes lead the
    // turn. Crossfade away before he speaks or raises another prop.
    const carrier = state.phase === "bet" && !prop ? held : 0;
    const watching = carrier * (2 * aim - 1);
    const play =
      carrier > 0.001
        ? {
            ...scripted,
            weight: watching * 0.416,
            turn: 0.24 * watching,
            bow: 0.071 * carrier + 0.143 * depth,
            bend: 0.286 * weight,
            left: 0.37 * weight * (0.67 + 0.33 * watching),
            spread: 0.17 * weight,
            open: 0.35 * weight,
          }
        : scripted;
    const route =
      state.transfer !== undefined ? marks("beard", state.transfer, true) : marks(prop, showAge, lobby);
    const act = expression(prop, route.age, movement.reading, movement.sip, movement.scan);
    const brush = styleBeard(prop === "beard" ? route.age : 0);
    const curl = styleTip(quiet || prop ? 0 : (state.twirlAge ?? movement.twirlAge ?? 0));
    const {
      quip: q,
      turn: chinTurn,
      easeIn,
      vision,
      slow,
      squint,
      air,
    } = live(time, dt, state, prop ? 1 : flight.attention + look + roll);
    const free = prop ? 1 - act.cue.show : 1 - flight.attention;
    const cheek = 0.87 * curl.smile + 0.384 * brush.spark + q.grin * free + Math.max(0, play.smile) * 0.71;
    const liftCoin = q.wave * (prop ? 0 : free) * (1 - roll);
    const lean = movement.lean + act.lean + easeIn * 0.246 - 0.225 * q.startle * free;
    const mix = (a: number, b: number, s: number) => (quiet ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
    const [open, wide] = phonemes[pose] || phonemes[0];
    // Sampled at audio time. A quiet syllable doesn't move the shoulders
    // like a burst of laughter, even when the mouth shapes coincide.
    const acting = quiet ? undefined : state.acting;
    const at = (kind: Acting) => (acting?.act === kind ? 1 : 0);
    const u = acting?.progress || 0;
    const swing = Math.sin(u * Math.PI),
      pulse = Math.sin(u * Math.PI * 2);
    const energy = acting?.energy || 0;
    const cue = (kind: Acting) => at(kind) * swing;
    const hurry = cue("rally") + cue("announce");
    const salute = cue("salute") + cue("approve") * 0.74;
    const surprise = cue("wonder");
    const aside = cue("aside") + 0.75 * cue("murmur");
    const wit = cue("challenge");
    const doubt = cue("sigh");
    const whisper = cue("secret");
    const ask = at("question") * Math.pow(u, 2) * Math.sin(Math.PI * u);
    const lift = at("cough") * clamp(u * 7.5) * clamp((1 - u) * 7);
    cover = mix(cover, lift, lift > cover ? 22 : 10);
    mirth = mix(mirth, at("laugh") * clamp(3.2 * swing), 12);
    effort = mix(effort, energy * at("cough"), 27);
    showCoin = lobby ? mix(showCoin, cue("coin") + 0.426 * hurry, 6) : 0;
    listen = mix(listen, aside + whisper + 0.417 * wit, 10);
    emphasis = mix(emphasis, energy, 21);
    height = mix(
      height,
      open +
        (talking ? 0 : q.startle * 0.35 + 0.438 * play.shock + 0.109 * play.active) +
        mirth * emphasis * 0.276 +
        surprise * 0.117,
      29,
    );
    width = mix(width, wide + 0.095 * cheek + mirth * 0.157 + wit * 0.085, 29);
    motion = mix(motion, talking && !quiet ? 1 : 0, 9);
    focus = mix(focus, mood, 4);
    const t = quiet ? 0 : time,
      beat = motion * Math.sin(t * 5.89) * 0.56 + 0.821 * (emphasis - motion * 0.42),
      tick = time - age;
    const nod = quiet ? 0 : (1 - Math.exp(-tick * 7)) * Math.exp(-tick * 1.47) * Math.sin(tick * 6.4);
    const loss = -0.49 * play.shock;
    const flourish = quiet
      ? 0
      : mood > 0
        ? clamp(tick * 3) * Math.exp(-tick * 0.9)
        : state.phase === "bet"
          ? nod * 0.63
          : 0;
    const turn = quiet
      ? 0
      : Math.sin(t * 0.782) * 0.021 -
        0.106 * chinTurn +
        q.yaw * free +
        tx * 0.088 * (1 - act.glass) +
        loss * 0.279 +
        doubt * 0.134 * pulse +
        0.035 * at("choice") * pulse;
    body.position.y = quiet
      ? 0
      : 0.022 * Math.sin(t * 2.35) +
        0.018 * slow +
        0.033 * easeIn +
        0.06 * q.startle * free +
        mirth * (0.092 * emphasis - 0.054) -
        0.066 * effort -
        0.048 * salute;
    body.rotation.z =
      0.016 * Math.sin(t * 1.26) +
      0.014 * slow +
      0.032 * chinTurn -
      0.051 * cover +
      0.021 * mirth -
      0.054 * lean;
    body.rotation.y =
      0.217 * brush.spark - 0.072 * brush.touch + 0.076 * lean - 0.056 * chinTurn - 0.076 * q.startle * free;
    body.position.z = 0.059 * easeIn - 0.084 * q.startle * free + 0.058 * cheek;
    body.position.x = 0.049 * lean;
    // The collar leads a reach. The solved wrist takes over as the
    // elbow unfolds, including unscripted reactions to a player's hand.
    const leftArm = Math.max(brush.weight, curl.weight, cover, play.left);
    const rightArm = Math.max(
      play.right,
      flight.attention,
      showCoin,
      liftCoin,
      route.wheel.lean,
      0.67 * route.reach - 0.47 * route.carry,
      handLift,
    );
    const address =
      !prop && !play.active && !quiet
        ? cue("choice") * (0.5 - (acting?.target ?? 0.5)) - 0.37 * cue("present") - 0.46 * ask
        : 0;
    const impulse = {
      lead: leftArm - rightArm + address,
      raise: Math.max(leftArm, rightArm, act.lift, play.spread),
      breath: 0.64 * Math.sin(t * 2.35) + 0.48 * slow,
      voice: quiet ? 0 : 0.57 * beat + 0.69 * effort + 0.51 * surprise - 0.46 * hurry,
      shrug: free * (q.startle + q.shrug) + 0.44 * play.shock,
      lean:
        lean + 0.61 * easeIn + 0.59 * listen + 0.58 * salute - 0.64 * surprise + 0.54 * ask - 0.39 * hurry,
      reset,
    };
    anatomy.stance(
      t,
      dt,
      play,
      route,
      carrier > 0.47 && Math.abs(watching) > 0.185 ? watching : 0,
      quiet,
      rig,
      impulse,
    );
    head.position.y = mix(
      head.position.y,
      0.072 +
        0.027 * easeIn +
        0.021 * slow -
        0.055 * salute -
        0.081 * effort -
        0.027 * whisper +
        0.037 * mirth * emphasis,
      11,
    );
    head.position.x = mix(head.position.x, 0.037 * cover - 0.034 * whisper + 0.041 * lean, 8.9);
    // The question sits to his right on screen. Rest over the collar and
    // glance towards the words, leaving the full turn for the prop stand.
    const readingLine = !prop && (state.phase === "think" || state.phase === "theme");
    const textLook = readingLine ? 0.07 + 0.086 * motion : 0;
    head.rotation.y = mix(
      head.rotation.y,
      textLook -
        rig.compensation +
        0.058 * curl.study -
        0.076 * curl.smile +
        turn +
        0.027 * beat +
        0.139 * play.aim +
        0.069 * play.weight +
        0.038 * cover -
        0.122 * showCoin +
        0.052 * listen +
        0.04 * hurry +
        look * (-0.155 + 0.486 * aim) -
        0.305 * glance +
        act.yaw +
        0.082 * brush.spark -
        0.214 * route.watch +
        0.243 * (route.tool === "kabuto" ? route.watch : 0),
      7,
    );
    head.rotation.x = mix(
      head.rotation.x,
      -0.066 +
        (quiet ? 0 : ty * 0.078) +
        beat * 0.033 +
        nod * 0.166 -
        0.029 * focus +
        0.016 * Math.sin(t * 1.28) +
        0.227 * salute +
        0.131 * doubt -
        0.091 * hurry -
        0.084 * ask +
        0.249 * cover +
        0.198 * effort -
        0.081 * mirth -
        0.092 * mirth * emphasis +
        0.155 * whisper +
        look * (0.196 - 0.106 * aim) +
        0.076 * depth * carrier +
        0.093 * roll -
        0.197 * flight.height +
        0.089 * chinTurn +
        0.044 * easeIn +
        q.pitch * free +
        play.pitch +
        0.219 * play.below +
        act.pitch -
        0.19 * brush.spark +
        0.116 * route.watch,
      10,
    );
    head.rotation.z = mix(
      head.rotation.z,
      -0.82 * body.rotation.z +
        0.008 * Math.sin(t * 0.889) +
        0.013 * beat -
        0.11 * cover +
        0.058 * listen +
        0.047 * wit -
        0.087 * surprise -
        0.032 * mirth -
        0.043 * lean +
        0.025 * easeIn -
        0.024 * chinTurn +
        0.77 * q.roll * free +
        0.76 * play.tilt +
        0.69 * act.tilt,
      5,
    );
    rig.look();
    const gust = quiet
      ? 0
      : clamp(
          air + 0.29 * Math.sin(t * 1.918) + act.wind * 2.35 + 0.49 * q.startle + 0.47 * play.shock,
          -1.9,
          2.38,
        );
    const angle =
      head.rotation.z -
      0.51 * head.rotation.y +
      0.37 * head.rotation.x +
      0.66 * body.rotation.z -
      0.32 * body.rotation.y +
      0.41 * body.rotation.x;
    const catchUp = knot(angle, dt, quiet) - angle;
    const lag = strand(gust, dt, quiet);
    bun.rotation.z = -0.137 + 0.44 * catchUp + 0.038 * lag;
    bun.rotation.x = 0.39 * catchUp + 0.023 * slow;
    bun.rotation.y = -0.31 * catchUp + 0.044 * lag;
    falls.rotation.y = 0.054 * lag - 0.26 * catchUp;
    falls.rotation.z = -0.049 * lag - 0.306 * catchUp;
    falls.rotation.x = -0.019 * slow + 0.124 * catchUp;
    nape.rotation.y = 0.059 * lag - 0.19 * catchUp;
    nape.rotation.z = 0.039 * gust + 0.16 * catchUp;
    ties.rotation.z =
      -0.048 + 0.036 * Math.sin(t * 2.84) + 0.039 * beat + 0.048 * lag + 0.114 * effort + 0.21 * catchUp;
    breeze.rotation.z = -0.024 * gust + 0.042 * nod + 0.094 * catchUp;
    breeze.rotation.y = 0.037 * Math.sin(t * 1.236) + 0.028 * beat;
    lips(
      height,
      width,
      clamp(
        focus +
          0.861 * play.smile +
          0.53 * cheek +
          0.29 * squint +
          0.805 * mirth +
          0.47 * wit -
          0.695 * cover -
          0.45 * doubt,
        -1,
        1,
      ),
    );
    whiskers.position.y = -0.322 + 0.042 * act.cup + (height - 0.315) * 0.024;
    whiskers.rotation.z = beat * 0.008 + mirth * emphasis * 0.015 + 0.005 * lag + 0.018 * play.tilt;
    jaw.position.y = -0.683 - (height - 0.315) * 0.097;
    goatee.rotation.x = mix(
      goatee.rotation.x,
      -0.031 * (height - 0.315) -
        0.055 * nod -
        0.023 * beat +
        act.wind * 0.061 +
        0.237 * act.cup +
        act.stroke * (0.117 - 0.103 * act.comb),
      7,
    );
    goatee.rotation.z = mix(
      goatee.rotation.z,
      turn * 0.28 +
        beat * 0.02 +
        0.044 * Math.sin(t * 1.37) +
        0.034 * lag -
        act.stroke * (0.051 + 0.119 * act.comb) +
        act.wind * 0.104 +
        0.148 * act.cup,
      4,
    );
    if (t > cycle) {
      blinking = t;
      cycle = t + 2.291 + Math.sin(t * 3.118) * 0.927;
    }
    const blink = quiet ? 0 : Math.pow(clamp(1 - Math.abs(t - blinking - 0.084) / 0.106), 0.71);
    for (const [i, eyePose] of eyes.entries()) {
      const s = i ? 1 : -1;
      const wink =
        i === 0 ? (q.active > 0 ? q.wink : at("challenge") * clamp(1 - Math.abs(u - 0.823) * 14) * 1.12) : 0;
      const squeeze = clamp(
        mirth * (0.548 + 0.417 * emphasis) +
          cover * 0.48 +
          effort * 0.83 +
          salute * 0.312 +
          0.33 * squint +
          0.18 * cheek +
          wink +
          act.shut +
          0.86 * curl.blink +
          play.blink +
          (i === 0 ? play.wink : 0) +
          (i === 1 ? 0.71 * act.glass : 0),
      );
      eyePose(
        (1 - blink) *
          (1 - squeeze) *
          clamp(
            0.956 -
              0.164 * focus +
              0.096 * beat +
              0.063 * nod +
              0.31 * q.startle +
              0.383 * play.shock +
              0.13 * play.brow +
              0.21 * surprise +
              0.066 * hurry -
              0.163 * listen,
            0.53,
            1.15,
          ),
        -0.059 * head.rotation.y +
          0.24 * textLook +
          0.052 * curl.study +
          (quiet ? 0 : tx * 0.038) -
          0.064 * showCoin +
          0.023 * whisper +
          0.061 * look * aim +
          0.012 * look -
          0.067 * glance +
          s * 0.023 * look +
          -0.042 * vision +
          act.gazeX +
          0.055 * play.aim +
          0.036 * watching,
        0.056 * head.rotation.x +
          (quiet ? 0 : -ty * 0.021) +
          0.004 * Math.sin(t * 0.811) -
          0.022 * salute -
          0.016 * showCoin -
          0.031 * look +
          0.055 * flight.height -
          0.014 * roll +
          -0.029 * vision -
          0.042 * q.look * free -
          0.023 * curl.study +
          act.gazeY -
          0.022 * depth * carrier -
          0.048 * play.below +
          0.026 * play.active,
      );
      const brow = brows[i];
      brow.position.y =
        0.23 +
        s * 0.004 +
        0.009 * Math.sin(t * 1.391 + s) +
        beat * 0.022 +
        (height - 0.315) * 0.019 +
        nod * (s === 1 ? 0.107 : 0.027) +
        0.029 * clamp(-focus) +
        0.041 * weight * carrier +
        0.047 * surprise +
        0.023 * ask +
        0.03 * hurry +
        0.02 * mirth -
        0.023 * cover +
        (s === 1 ? 0.069 : -0.01) * listen -
        0.017 * wink +
        0.041 * flight.height +
        0.027 * glance * (i ? 1 : -0.33) +
        0.062 * q.startle +
        (i ? 0.097 : -0.018) * q.eyebrow +
        (i ? 0.05 : -0.012) * squint +
        0.033 * Math.abs(chinTurn) +
        curl.smile * (i ? 0.079 : -0.009) +
        brush.spark * (i ? 0.128 : -0.018) +
        act.raised * (i ? 0.49 : 1.04) +
        play.brow * (i ? 0.103 : 0.069) +
        play.smile * 0.019;
      brow.rotation.z =
        s *
        (-0.063 +
          0.143 * q.eyebrow -
          0.232 * play.brow +
          0.123 * play.smile +
          0.089 * chinTurn +
          0.16 * focus +
          0.062 * motion -
          0.165 * clamp(-focus) +
          0.018 * Math.sin(t * 2.37));
    }
    arm.rotation.x = arm.rotation.y = 0;
    arm.position.z = 1.02;
    arm.rotation.z =
      -0.084 * liftCoin + 0.034 * chinTurn + flourish * 0.07 + flight.grip * 0.71 - 0.078 * roll;
    wrist.rotation.z =
      0.02 +
      beat * 0.029 +
      nod * 0.079 +
      Math.sin(t * 1.35) * 0.019 +
      0.059 * showCoin +
      0.053 * cover +
      flight.grip +
      0.164 * roll +
      0.12 * liftCoin -
      0.113 * chinTurn;
    wrist.rotation.y =
      Math.sin(t * 1.491) * 0.132 +
      beat * 0.072 +
      flourish * 0.26 +
      0.396 * roll +
      0.316 * chinTurn +
      0.136 * liftCoin;
    wrist.rotation.x = 0.024 * Math.sin(t * 2.355) + beat * 0.025;
    arm.position.y =
      -1.614 +
      beat * 0.043 +
      nod * 0.066 +
      motion * 0.079 +
      focus * 0.102 +
      flourish * 0.22 +
      showCoin * 0.236 -
      0.211 * cover -
      0.134 * doubt +
      0.063 * mirth * emphasis +
      flight.wrist +
      0.116 * roll +
      0.181 * liftCoin +
      0.123 * chinTurn +
      0.042 * slow;
    arm.position.x = -2.047 - 0.038 * roll - 0.047 * flight.attention + 0.081 * liftCoin;
    thumb.rotation.z = 0.137 * flight.open + 0.076 * roll;
    thumb.rotation.y = 0.123 * flight.open + 0.039 * roll;
    finger.rotation.z = -0.131 * flight.open + 0.041 * roll;
    finger.rotation.y = -0.194 * flight.open - 0.032 * roll;
    // The wrist moves even while the coin is in the air. Record the release
    // in the actor's frame and solve for local position until the catch.
    metal.position.set(-5.3 * roll, 5.2 * roll, 0);
    metal.rotation.set(0.02 - 0.096 * roll, -0.1 + 0.107 * roll, -0.069 - 0.67 * roll);
    const bend = cover * cover * (3 - 2 * cover);
    metal.visible = lobby;
    // The lobby is the only scene where the kōban is in his fingers.
    // Once play starts the same wrist can rest on the sash or gesture.
    const indicate =
      (talking
        ? 0.15 + 0.42 * cue("present") + 0.44 * cue("announce") + 0.227 * cue("question") + 0.33 * hurry
        : 0) +
      0.39 * weight * carrier +
      0.61 * q.active +
      0.14 * liftCoin +
      0.27 * easeIn;
    handLift = mix(handLift, clamp(indicate * (1 - play.active) + play.right, 0, 1.16), 9.2);
    if (!lobby) {
      const h = handLift;
      arm.position.set(
        -1.899 - 0.287 * play.spread - 0.112 * play.weight - 0.081 * h,
        -3.296 + 1.97 * h + 0.047 * slow,
        1.24 + 0.104 * h,
      );
      arm.rotation.set(
        0.166 + 0.21 * play.bow,
        -0.538 + 0.12 * play.turn + 0.319 * h,
        -1.11 + 1.153 * h + 0.182 * play.tilt + 0.302 * play.spread,
      );
      wrist.rotation.z += 0.071 * h - 0.086 * play.spread;
      wrist.rotation.y -= 0.294 * (1 - h);
      finger.rotation.z += -0.313 * (1 - h) * (1 - play.open);
      finger.rotation.y += 0.263 * (1 - h);
      thumb.rotation.z += 0.141 * (1 - play.open);
      thumb.rotation.y -= 0.17;
    }
    // Keep the free forearm on its own side. A relaxed fist can cover
    // a cough or rest below the chin. Nothing points at the answers.
    const raise = Math.max(brush.weight, curl.weight, bend);
    fist.visible = true;
    palm.rotation.set(0, 0, 0);
    knuckle.rotation.set(0, 0, 0);
    thenar.rotation.set(0, 0, 0);
    fist.position.set(0.961 - 0.753 * bend, -3.899 + 3.221 * bend - 0.108 * effort, 1.71 + 0.143 * bend);
    fist.rotation.set(0, -0.12 + 0.278 * bend, 0.074 + 0.423 * bend - 0.069 * effort);
    // Drive the free hand from a cuff target. The raised hand still
    // combs his beard or covers a cough, with a continuous return to rest.
    const l = play.left;
    restingAngle.setFromEuler(
      angles.set(
        0.09 - 0.133 * l,
        0.536 - 0.276 * l - 0.119 * play.weight,
        1.509 - 1.326 * l + 0.069 * slow - 0.391 * play.spread,
      ),
    );
    restHand.set(
      1.924 + 0.353 * play.spread - 0.19 * l,
      -3.171 + 1.884 * l + 0.054 * slow + 0.13 * act.stroke,
      1.08 + 0.246 * l,
    );
    elbowDelta.copy(anatomy.free).multiply(fist.scale).applyQuaternion(restingAngle);
    restHand.sub(elbowDelta);
    handAngle.copy(fist.quaternion);
    fist.quaternion.copy(restingAngle).slerp(handAngle, bend);
    fist.position.lerp(restHand, 1 - bend);
    const offer = clamp(play.open * 1.25 + 0.31 * play.spread);
    gesture(
      flourishAt(cueActive && !ending ? state.curtain : undefined, time - age),
      lobby ? 0 : (0.247 + 0.661 * handLift + 0.36 * offer) * (1 - act.cue.lower),
      (1 - raise) * (0.194 + 0.79 * Math.max(l, offer)),
    );
    knuckle.rotation.z += 0.034 * l;
    thenar.rotation.z -= 0.059 * l;
    const wear = props.tick(
      time,
      prop,
      route,
      prop === "scroll"
        ? { ...act.cue, question: state.episode?.question, unroll: movement.unroll }
        : act.cue,
      lobby,
      state.transfer !== undefined,
    );
    if (ending && !prop) props.host(ending, time - age);
    const tuck = clamp((wear - 0.294) * 1.62);
    cap.scale.set(1 - 0.036 * tuck, 1 - 0.112 * tuck, 1 - 0.086 * tuck);
    bun.visible = ties.visible = wear < 0.789;
    breeze.scale.set(1 - 0.731 * tuck, 1 - 0.347 * tuck, 1 - 0.178 * tuck);
    anatomy.move(t, dt, quiet, play, gust, arm, fist, route, props.drives, rig, impulse);
    // World-space effects sample the solved hand, including the clavicle.
    if (flight.height > 0) {
      grip.updateWorldMatrix(true, false);
      if (!wasUp) {
        grip.getWorldPosition(start);
        actor.worldToLocal(start);
        grip.getWorldQuaternion(axis).multiply(metal.quaternion);
      }
      grip.getWorldPosition(flightPoint);
      actor.worldToLocal(flightPoint);
      const arc = flight.turns;
      const handoff = arc ** 3 * (4 - 3 * arc);
      flightPoint.lerpVectors(start, flightPoint, handoff);
      flightPoint.x -= 0.113 * flight.height;
      flightPoint.y += 1.322 * flight.height;
      flightPoint.z += 0.194 * flight.height;
      actor.localToWorld(flightPoint);
      metal.position.copy(grip.worldToLocal(flightPoint));
      grip.getWorldQuaternion(inverse);
      rotation.copy(axis).slerp(metal.quaternion.premultiply(inverse), handoff);
      metal.quaternion.setFromAxisAngle(spinAxis, Math.PI * 2 * arc);
      metal.quaternion.premultiply(rotation).premultiply(inverse.invert());
    }
    wasUp = flight.height > 0;
    props.finish(route, lobby, state.wings ?? 0);
    fabric(t, dt, quiet, head, height - 0.315, gust, raise + l);
    tassels.forEach((m, i) => {
      m.rotation.z =
        hanging[i] +
        (quiet
          ? 0
          : 0.056 * Math.sin(t * 2.305 + i * 0.613) +
            0.021 * beat +
            0.074 * nod +
            0.091 * flourish +
            0.063 * lean +
            0.049 * gust +
            0.45 * rig.collars[i < tassels.length / 2 ? 0 : 1].lag +
            0.19 * (body.rotation.y - rig.hips.rotation.y));
    });
    return {
      ...route,
      prop,
      waiting: movement.waiting,
      reading: movement.reading !== undefined,
      action:
        curl.weight > 0.01
          ? "twirl"
          : act.cup > 0.75
            ? "sip"
            : movement.scan !== undefined && movement.scan < 1
              ? "read"
              : prop === "clap" && (act.cue.reading?.slate ?? 0) > 0.54
                ? "lift-clap"
                : prop && route.t >= 2.8
                  ? "show"
                  : "",
      verdictTime: time - age,
      hostEnding: isEnding(ending),
      present: play.active,
    };
  };
  return {
    actor,
    run,
    body,
    head,
    arm,
    fist,
    metal,
    anatomy,
    rig,
    stage: props.stage,
    grip,
    goatee,
    brush: styleBeard.pose,
    curl: styleTip.pose,
    drives: props.drives,
  };
}
