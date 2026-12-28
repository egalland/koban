import { presence } from "../../lib/presence";
import { spring } from "../../lib/gesture";
import * as T from "three";
import { group, clamp, batch } from "./form";
import { complexion } from "./complexion";
import { eye, mouth } from "./expression";
import { mane } from "./mane";
import { armor } from "./yoroi";
import { drape } from "./drape";
import { expression, pantomime } from "./pantomime";
import { gestures, type Stage } from "../../lib/gesture";
import type { Acting } from "../../lib/lines";
export type Expression = Stage & { pose: number; tx: number; ty: number };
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
export function genzo(p: T.Object3D, compact = false, seed = Math.random()) {
  const actor = group(p);
  actor.userData.compact = compact;
  const body = group(actor);
  const head = group(body, 0.114, 0.072, 0.022);
  head.rotation.set(-0.164, -0.46, 0.241, "ZXY");
  head.scale.set(1.026, 0.993, 1.012);
  complexion(head);
  const eyes = [eye(head, -1), eye(head, 1)];
  const { brows, breeze, nape, bun, ties, jaw, goatee, whiskers } = mane(head);
  goatee.scale.y = 0.974;
  const lips = mouth(head);
  const {
    wrist,
    arm,
    tassels,
    fist,
    shoulders,
    pose: grip,
    thumb,
    finger,
    metal,
    palm,
    left,
    knuckle,
    thenar,
  } = armor(body);
  bind(
    actor,
    new Set([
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
      ...shoulders,
      ...tassels,
      ...brows,
      breeze,
      nape,
      bun,
      ties,
      whiskers,
      jaw,
      goatee,
    ]),
  );
  const hanging = tassels.map((m) => m.rotation.z);
  const resting = shoulders.map((m) => ({
    angle: m.rotation.z,
    level: m.position.y,
    side: Math.sign(m.position.x),
  }));
  batch(actor);
  const fabric = drape(breeze, nape, goatee, whiskers, ties, arm, fist);
  const perform = gestures(seed);
  const live = presence(seed),
    knot = spring(1.69, 0.55),
    strand = spring(1.4, 0.62);
  const props = pantomime(actor, head, arm, wrist, grip, metal, thumb, finger);
  const inverse = new T.Quaternion(),
    flightPoint = new T.Vector3();
  const start = new T.Vector3(),
    axis = new T.Quaternion();
  const rotation = new T.Quaternion(),
    spinAxis = new T.Vector3(1, 0.163, 0.294).normalize();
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
    const dt = Math.min(0.09, Math.max(0, time - now));
    now = time;
    if (state.phase !== oldPhase) {
      age = time;
      oldPhase = state.phase;
    }
    const { quiet, talking, pose, tx, ty, mood } = state;
    const movement = perform(time, state);
    const { flight, aim, roll, glance, look, prop } = movement;
    const act = expression(prop, movement.age);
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
    const cheek = q.grin * free;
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
    showCoin = mix(showCoin, cue("coin") + 0.426 * hurry, 6);
    listen = mix(listen, aside + whisper + 0.417 * wit, 10);
    emphasis = mix(emphasis, energy, 21);
    height = mix(
      height,
      open + (talking ? 0 : q.startle * 0.35) + mirth * emphasis * 0.276 + surprise * 0.117,
      29,
    );
    width = mix(width, wide + 0.095 * cheek + mirth * 0.157 + wit * 0.085, 29);
    motion = mix(motion, talking && !quiet ? 1 : 0, 9);
    focus = mix(focus, mood, 4);
    const t = quiet ? 0 : time,
      beat = motion * Math.sin(t * 5.89) * 0.56 + 0.821 * (emphasis - motion * 0.42),
      tick = time - age;
    const nod = quiet ? 0 : (1 - Math.exp(-tick * 7)) * Math.exp(-tick * 1.47) * Math.sin(tick * 6.4);
    const loss = quiet || mood >= 0 ? 0 : clamp(tick * 4) * Math.exp(-tick * 0.934) * Math.sin(tick * 8.01);
    const flourish = quiet
      ? 0
      : mood > 0
        ? clamp(tick * 3) * Math.exp(-tick * 0.9)
        : state.phase === "bet"
          ? nod * 0.63
          : 0;
    const turn = quiet
      ? 0
      : Math.sin(t * 0.782) * 0.04 -
        0.168 * chinTurn +
        q.yaw * free +
        tx * 0.146 * (1 - act.glass) +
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
    body.rotation.y = 0.076 * lean - 0.056 * chinTurn - 0.076 * q.startle * free;
    body.position.z = 0.059 * easeIn - 0.084 * q.startle * free + 0.058 * cheek;
    body.position.x = 0.049 * lean;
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
    head.position.x = mix(head.position.x, 0.114 + 0.058 * cover - 0.056 * whisper + 0.064 * lean, 8.9);
    head.rotation.y = mix(
      head.rotation.y,
      -0.405 -
        0.106 * focus +
        0.108 * motion +
        turn +
        0.04 * beat +
        0.342 * cover -
        0.122 * showCoin +
        0.111 * listen +
        0.1 * hurry +
        look * (0.176 + 0.367 * aim) -
        0.305 * glance +
        act.yaw,
      7,
    );
    head.rotation.x = mix(
      head.rotation.x,
      -0.132 +
        (quiet ? 0 : ty * 0.078) +
        beat * 0.033 +
        nod * 0.166 -
        0.069 * focus +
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
        0.093 * roll -
        0.197 * flight.height +
        0.089 * chinTurn +
        0.044 * easeIn +
        q.pitch * free +
        act.pitch,
      10,
    );
    head.rotation.z = mix(
      head.rotation.z,
      0.17 +
        0.037 * Math.sin(t * 0.889) +
        0.028 * beat +
        focus * 0.113 -
        0.069 * motion -
        0.261 * cover +
        0.131 * listen +
        0.084 * wit -
        0.145 * surprise -
        0.06 * mirth -
        0.122 * lean +
        0.077 * easeIn -
        0.065 * chinTurn +
        q.roll * free +
        act.tilt,
      5,
    );
    const gust = quiet
      ? 0
      : clamp(air + 0.29 * Math.sin(t * 1.918) + act.wind * 2.35 + 0.49 * q.startle, -1.9, 2.38);
    const angle = head.rotation.z - 0.51 * head.rotation.y + 0.37 * head.rotation.x;
    const catchUp = knot(angle, dt, quiet) - angle;
    const lag = strand(gust, dt, quiet);
    bun.rotation.z = -0.137 + 0.44 * catchUp + 0.038 * lag;
    bun.rotation.x = 0.39 * catchUp + 0.023 * slow;
    bun.rotation.y = -0.31 * catchUp + 0.044 * lag;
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
        focus + 0.53 * cheek + 0.29 * squint + 0.805 * mirth + 0.47 * wit - 0.695 * cover - 0.45 * doubt,
        -1,
        1,
      ),
    );
    whiskers.position.y = -0.322 + (height - 0.315) * 0.024;
    whiskers.rotation.z = beat * 0.028 + mirth * emphasis * 0.042 + 0.023 * lag + 0.046 * cheek;
    jaw.position.y = -0.683 - (height - 0.315) * 0.097;
    goatee.rotation.x = mix(
      goatee.rotation.x,
      -0.031 * (height - 0.315) -
        0.055 * nod -
        0.023 * beat +
        act.wind * 0.061 +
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
        act.wind * 0.104,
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
              0.21 * surprise +
              0.066 * hurry -
              0.163 * listen,
            0.53,
            1.15,
          ),
        -0.079 * head.rotation.y +
          (quiet ? 0 : tx * 0.038) -
          0.064 * showCoin +
          0.023 * whisper +
          0.061 * look * aim +
          0.012 * look -
          0.067 * glance +
          s * 0.023 * look +
          -0.042 * vision +
          act.gazeX,
        0.056 * head.rotation.x +
          (quiet ? 0 : -ty * 0.021) +
          0.004 * Math.sin(t * 0.811) -
          0.022 * salute -
          0.016 * showCoin -
          0.031 * look +
          0.055 * flight.height -
          0.014 * roll +
          -0.029 * vision -
          0.042 * q.look * free +
          act.gazeY,
      );
      const brow = brows[i];
      brow.position.y =
        0.23 +
        s * 0.024 +
        0.009 * Math.sin(t * 1.391 + s) +
        beat * 0.022 +
        (height - 0.315) * 0.019 +
        nod * (s === 1 ? 0.107 : 0.027) +
        0.029 * clamp(-focus) +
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
        act.raised * (i ? 0.49 : 1.04);
      brow.rotation.z =
        s *
        (-0.063 +
          0.143 * q.eyebrow +
          0.089 * chinTurn +
          0.16 * focus +
          0.062 * motion -
          0.165 * clamp(-focus) +
          0.018 * Math.sin(t * 2.37));
    }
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
    const bend = cover * cover * (3 - 2 * cover);
    props(prop, movement.age, act);
    // Keep the free forearm on its own side. A relaxed fist can cover
    // a cough or rest below the chin. Nothing points at the answers.
    const chin = act.stroke * (1 - bend);
    const raise = Math.max(chin, bend);
    const brush = chin * act.comb;
    const spread = chin * (1 - 0.83 * act.hold);
    fist.visible = raise > 0.013;
    palm.rotation.z = 0.096 * chin - 0.17 * brush;
    palm.rotation.y = 0.061 * chin + 0.187 * brush;
    knuckle.rotation.z = 0.31 * spread + 0.162 * chin;
    knuckle.rotation.y = -0.108 * chin - 0.071 * spread;
    thenar.rotation.z = -0.143 * spread;
    thenar.rotation.y = 0.269 * chin - 0.091 * act.hold;
    fist.position.set(
      0.961 - 0.753 * bend - 0.887 * chin - 0.313 * brush,
      -3.899 + 3.221 * bend - 0.108 * effort + 2.827 * chin - 0.337 * brush,
      1.71 + 0.143 * bend + 0.036 * chin + 0.076 * brush,
    );
    fist.rotation.z = 0.074 + 0.423 * bend - 0.069 * effort + 0.259 * chin + 0.103 * brush;
    fist.rotation.y = -0.12 + 0.278 * bend + 0.074 * chin;
    for (const [i, joint] of shoulders.entries()) {
      const { side, angle, level } = resting[i];
      const reach =
        side > 0 ? 0.78 * raise : 0.26 * act.lift + 0.58 * flight.attention + 0.5 * showCoin + 0.31 * roll;
      joint.position.y =
        level +
        0.046 * slow +
        (0.081 * q.startle + 0.137 * q.shrug) * free +
        0.057 * side * easeIn +
        0.076 * reach +
        (quiet ? 0 : 0.012 * Math.sin(2.35 * t + i * 0.51) + 0.018 * beat);
      joint.rotation.z =
        angle +
        side *
          (0.097 * reach +
            0.033 * slow +
            (0.041 * q.startle + 0.094 * q.shrug) * free +
            0.014 * beat +
            0.009 * Math.sin(2.29 * t));
    }
    fabric(t, dt, quiet, head, height - 0.315, gust, raise);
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
            0.049 * gust);
    });
  };
  return { actor, run };
}
