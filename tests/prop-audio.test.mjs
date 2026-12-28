import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { PropAudio } from "../lib/prop-audio.ts";
import { bank, sampleRate } from "../lib/foley-bank.ts";

function context() {
  const starts = [],
    stops = [],
    targets = [];
  let decodes = 0;
  const node = { connect() {}, disconnect() {} };
  const audio = {
    currentTime: 5,
    state: "running",
    destination: node,
    createGain() {
      return {
        ...node,
        gain: {
          value: 0,
          setTargetAtTime(v) {
            targets.push(v);
          },
        },
      };
    },
    createBufferSource() {
      return {
        ...node,
        playbackRate: { value: 1 },
        start(when, offset, duration) {
          starts.push({ when, offset, duration, pitch: this.playbackRate.value });
        },
        stop(t) {
          stops.push(t);
        },
      };
    },
    async decodeAudioData() {
      decodes++;
      return { duration: 24 };
    },
  };
  return { audio, starts, stops, targets, decodes: () => decodes };
}

test("un seul décodage, des effets indépendants de la voix, aucune lecture différée", async (t) => {
  const fx = new PropAudio();
  const { audio, starts, stops, targets, decodes } = context();
  const original = globalThis.document;
  t.after(() => {
    fx.release();
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = { hidden: false };
  const requests = t.mock.method(globalThis, "fetch", async () => new Response(new Uint8Array(4)));
  fx.setEnabled(false);
  fx.attach(audio);
  assert.equal(requests.mock.callCount(), 0);
  fx.setEnabled(true);
  fx.attach(audio);
  fx.attach(audio);
  fx.play("draw", 0.8, 0.85);
  await setImmediate();
  assert.equal(requests.mock.callCount(), 1);
  assert.equal(decodes(), 1);
  assert.equal(starts.length, 0);
  fx.setVolume(0.75);
  assert.equal(targets.at(-1), 0.75);
  fx.dialogue(true);
  assert.ok(targets.at(-1) > 0 && targets.at(-1) < 0.75);
  fx.play("draw", 0.8, 0.85, 0.25);
  assert.deepEqual(starts, [
    { when: 5.25, offset: bank.draw[0] / sampleRate, duration: bank.draw[1] / sampleRate, pitch: 0.85 },
  ]);
  fx.dialogue(false);
  assert.equal(targets.at(-1), 0.75);
  fx.setEnabled(false);
  assert.equal(targets.at(-1), 0);
  assert.equal(stops.length, 1);
  fx.play("clap", 0.88, 1);
  fx.setEnabled(true);
  audio.state = "suspended";
  fx.play("clap", 0.88, 1);
  audio.state = "running";
  document.hidden = true;
  fx.play("don", 0.88, 1);
  document.hidden = false;
  fx.setVolume(0);
  fx.play("clac", 0.88, 1);
  assert.equal(starts.length, 1);
  fx.setVolume(0.4);
  fx.play("wood", 0.33, 1);
  assert.equal(starts.length, 2);
  fx.release();
  fx.play("wood", 0.33, 1);
  assert.equal(stops.length, 2);
  assert.equal(starts.length, 2);
});
test("une piste inaccessible ne boucle pas sur les requêtes à chaque contact", async (t) => {
  const fx = new PropAudio(),
    { audio, starts } = context();
  const requests = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Hors ligne");
  });
  const original = globalThis.document;
  t.after(() => {
    fx.release();
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = { hidden: false };
  fx.attach(audio);
  await setImmediate();
  for (let i = 0; i < 8; i++) {
    fx.play("don", 0.8, 1);
    await setImmediate();
  }
  assert.equal(starts.length, 0);
  assert.equal(requests.mock.callCount(), 1);
});
