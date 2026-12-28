import test from "node:test";
import { strict as assert } from "node:assert";
import { tempo } from "../lib/tempo.ts";

test("le débit de lecture change la durée sans modifier la hauteur de la voix", () => {
  for (const hz of [22050, 44100, 48000]) {
    const input = Float32Array.from(
      { length: hz * 2 },
      (_, i) => 0.46 * Math.sin((2 * Math.PI * 114 * i) / hz) + 0.17 * Math.sin((2 * Math.PI * 228 * i) / hz),
    );
    const backup = input.slice();
    assert.equal(tempo(input, hz, 1), input);
    for (const ratio of [0.8, 0.95, 1.05, 1.13, 1.3]) {
      const audio = tempo(input, hz, ratio);
      assert.equal(audio.length, Math.round(input.length / ratio));
      let crossings = 0;
      const start = Math.round(hz * 0.09),
        end = audio.length - start;
      for (let i = start; i < end; i++) {
        if (audio[i - 1] < 0 && audio[i] >= 0) crossings++;
        if (!Number.isFinite(audio[i]) || Math.abs(audio[i] - audio[i - 1]) > 0.1)
          assert.fail("Discontinuité");
      }
      const fundamental = (crossings * hz) / (end - start);
      assert.ok(Math.abs(fundamental - 114) < 1.6, "fréquence " + fundamental + " Hz à " + ratio);
    }
    assert.deepEqual(input, backup);
  }
});

test("l’étirement respecte le silence et la position des pauses pour les lèvres", () => {
  const hz = 22050;
  const input = Float32Array.from({ length: hz * 3 }, (_, i) =>
    i < hz * 0.48 || (i > hz * 0.92 && i < hz * 2) || i > hz * 2.83
      ? 0
      : 0.7 * Math.sin((2 * Math.PI * 138 * i) / hz),
  );
  for (const ratio of [0.8, 1.3]) {
    const audio = tempo(input, hz, ratio);
    const amplitude = (a, b) =>
      Math.max(...audio.slice(Math.round((a * hz) / ratio), Math.round((b * hz) / ratio)));
    assert.equal(amplitude(0, 0.39), 0);
    assert.equal(amplitude(1.05, 1.94), 0);
    assert.ok(amplitude(0.53, 0.85) > 0.6);
    assert.ok(amplitude(2.03, 2.77) > 0.6);
    assert.equal(amplitude(2.91, 3), 0);
  }
  assert.equal(tempo(new Float32Array(0), hz, 0.8).length, 0);
});
