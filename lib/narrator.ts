import { lineKey, mise, type Line, type Performance } from "./lines";
import { PropAudio } from "./prop-audio";
import { tempo } from "./tempo";
export { welcome, mise, hurry, reading, type Line } from "./lines";

export function frenchVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const score = (v: SpeechSynthesisVoice) =>
    (/henri|paul|claude|thomas|daniel|remy|rémy|yves|antoine|nicolas|alain|jean|audric|françois|lucas|jacques|guillaume|\bmale\b/i.test(
      v.name,
    )
      ? 10
      : 0) +
    (/natural|enhanced|premium|neural|améliorée|multilingual/i.test(v.name) ? 6 : 0) +
    (/^fr[-_]FR/i.test(v.lang) ? 3 : 0);
  return window.speechSynthesis
    .getVoices()
    .filter((v) => /^fr\b|^fr_/i.test(v.lang))
    .sort((a, b) => score(b) - score(a));
}

type Entry = [string, number, number, string, string];
type Score = Record<string, Entry>;
const parts = new Map<string, Promise<ArrayBuffer>>();
let index: Promise<Score> | undefined;
async function asset(name: string) {
  const r = await fetch("./voix/" + name + (name === "partition.json" ? "?v=20" : "?v=9"), {
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw Error("Piste indisponible");
  return r;
}
const score = () =>
  (index ??= asset("partition.json")
    .then((r) => r.json() as Promise<Score>)
    .catch((e) => {
      index = undefined;
      throw e;
    }));
function pack(name: string) {
  let data = parts.get(name);
  if (!data) {
    data = asset(name + ".mp3")
      .then((r) => r.arrayBuffer())
      .catch((e) => {
        parts.delete(name);
        throw e;
      });
    if (parts.size >= 12) parts.delete(parts.keys().next().value!);
    parts.set(name, data);
  }
  return data;
}

export class Narrator {
  readonly effects = new PropAudio();
  configure(speed: number, voice: string) {
    this.speed = speed;
    this.voice = voice;
  }
  subscribe(speaking: (value: Line | undefined) => void, error: () => void) {
    this.speaking = (line) => {
      this.effects.dialogue(!!line);
      speaking(line);
    };
    this.error = error;
  }
  sequence = 0;
  timer = 0;
  active = false;
  private asidePending = false;
  get canQuip() {
    return !this.active || this.asidePending;
  }
  prepareMise(final: boolean) {
    if (this.voice) return;
    if (final) void pack("victoires").catch(() => {});
    void score()
      .then((sheet) => {
        const entry = sheet[lineKey(mise(final)[0].text)];
        if (entry) return pack(entry[0]);
      })
      .catch(() => {});
  }
  prepareBanter() {
    if (!this.voice && this.reactions) {
      void pack("chambrage").catch(() => {});
      void pack("trappes").catch(() => {});
      void pack("apartes").catch(() => {});
      void pack("accessoires").catch(() => {});
    }
  }
  reactions = true;
  speed = 1;
  voice = "";
  speaking: (value: Line | undefined) => void = () => {};
  error: () => void = () => {};
  private ctx?: AudioContext;
  private source?: AudioBufferSourceNode;
  private mouth?: { start: number; rate: number; frames: string; power: string; line: Line };
  private utterance?: SpeechSynthesisUtterance;
  private started = 0;
  private spokenLine?: Line;
  private suspended?: () => void;

  setReactions(enabled: boolean) {
    this.reactions = enabled;
    if (!enabled && this.mouth?.line.extra) this.source?.stop();
  }
  direction = (): Performance | undefined => {
    const m = this.mouth;
    if (!m || !this.ctx) {
      // La voix choisie sur l’appareil n’a pas de partition. Le début et
      // la fin du geste restent attachés aux événements réels de la lecture.
      if (!this.utterance || !this.started || !this.spokenLine) return;
      const line = this.spokenLine;
      const elapsed = (performance.now() - this.started) / 1000;
      const length = Math.max(0.56, line.text.length / 14) / Math.max(0.5, this.utterance.rate);
      return { act: line.act, target: line.target, progress: Math.min(0.94, elapsed / length), energy: 0.45 };
    }
    const frame = Math.max(0, (this.ctx.currentTime - m.start) * m.rate * 30);
    const k = Math.floor(frame);
    const power = (i: number) => Number.parseInt(m.power[i] || "0", 16) / 15;
    return {
      act: m.line.act,
      target: m.line.target,
      progress: Math.min(1, frame / m.frames.length),
      energy: power(k) + (power(k + 1) - power(k)) * (frame - k),
    };
  };
  // Lire l'horloge de la carte son, même si le rendu 3D a sauté une image.
  pose = () => {
    if (this.mouth && this.ctx) {
      const m = this.mouth,
        i = Math.floor((this.ctx.currentTime - m.start) * m.rate * 30);
      return +(m.frames[i] || 0);
    }
    if (this.utterance && this.started)
      return [1, 5, 4, 7, 3, 7, 2, 4, 6, 5][Math.floor((performance.now() - this.started) / 82) % 10] || 0;
    return 0;
  };
  unlock = () => {
    if ((!this.voice || this.effects.enabled) && typeof AudioContext !== "undefined") {
      try {
        const ctx = (this.ctx ??= new AudioContext());
        this.effects.attach(ctx);
        const resume = () => {
          if (ctx.state === "running") this.suspended?.();
        };
        if (ctx.state !== "running")
          void ctx
            .resume()
            .then(resume)
            .catch(() => {});
        else resume();
      } catch {}
    }
  };
  stop() {
    ++this.sequence;
    this.asidePending = false;
    window.clearTimeout(this.timer);
    this.suspended = undefined;
    this.mouth = undefined;
    this.started = 0;
    if (this.source) {
      this.source.onended = null;
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {}
      this.source = undefined;
    }
    if (this.utterance && "speechSynthesis" in window) window.speechSynthesis.cancel();
    this.utterance = undefined;
    this.spokenLine = undefined;
    this.active = false;
    this.speaking(undefined);
  }
  release() {
    this.stop();
    this.effects.release();
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
  }
  speak(lines: Line[], waitIfBusy = false) {
    if (waitIfBusy && this.active) return;
    this.stop();
    this.active = true;
    this.unlock();
    const begin = performance.now();
    const token = this.sequence,
      ok = () => token === this.sequence;
    const fail = () => {
      if (ok()) {
        this.stop();
        this.error();
      }
    };
    const run = (i: number): void => {
      if (!ok()) return;
      this.asidePending = false;
      const l = lines[i];
      if (l?.extra && (!this.reactions || this.voice || !this.ctx)) return run(i + 1);
      if (!l) {
        this.active = false;
        this.speaking(undefined);
        return;
      }
      const next = () => {
        if (!ok()) return;
        this.mouth = undefined;
        this.source = undefined;
        this.utterance = undefined;
        this.spokenLine = undefined;
        this.started = 0;
        this.speaking(undefined);
        // Une blague de mise peut prendre la place d'un aparté qui n'a
        // pas encore commencé, jamais celle d'une phrase en cours.
        this.asidePending = !!lines[i + 1]?.extra;
        this.timer = window.setTimeout(() => run(i + 1), l.gap / this.speed);
      };
      // Une voix de l'appareil se choisit pour toute la lecture. Une piste
      // manquante ne doit jamais changer de comédien au milieu d'une question.
      const device = () => {
        if (!ok()) return;
        if (l.extra) {
          next();
          return;
        }
        if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return fail();
        const list = frenchVoices();
        const voice = list.find((v) => v.name === this.voice) || list[0];
        const u = new SpeechSynthesisUtterance(
          l.text
            .replace(/[\u202f\u00a0](?=\d)/g, "")
            .replace(/kōbans?/gi, "kobane")
            .replace(/shōgun/gi, "chogoune")
            .replace(/Genzō/gi, "Guènzo"),
        );
        if (voice) u.voice = voice;
        u.lang = voice?.lang || "fr-FR";
        u.pitch = l.pitch;
        u.rate = l.speed * this.speed;
        u.onstart = () => {
          if (ok()) {
            this.spokenLine = l;
            this.started = performance.now();
            this.speaking(l);
          }
        };
        u.onend = next;
        u.onerror = (e) => {
          if (e.error !== "canceled" && e.error !== "interrupted") fail();
        };
        this.utterance = u;
        try {
          window.speechSynthesis.speak(u);
        } catch {
          fail();
        }
      };
      const ctx = this.ctx;
      if (!ctx || this.voice) {
        const wait = (l.delay ?? 0) - (performance.now() - begin);
        if (wait > 0) this.timer = window.setTimeout(device, wait);
        else device();
        return;
      }
      const play = async () => {
        const sheet = await score();
        if (!ok()) return;
        const item = sheet[lineKey(l.text)];
        if (!item) return fail();
        const [name, start, len, frames, power] = item;
        const track = pack(name);
        if (i === 0)
          for (const phrase of lines.slice(1)) {
            const e = sheet[lineKey(phrase.text)];
            if (e) void pack(e[0]).catch(() => {});
          }
        const bytes = await track;
        if (!ok()) return;
        const buffer = await ctx.decodeAudioData(bytes.slice(start, start + len));
        if (!ok()) return;
        const launch = () => {
          if (!ok()) return;
          this.suspended = undefined;
          if (l.extra && !this.reactions) {
            next();
            return;
          }
          // La prise contient déjà l'intonation et le rythme de Genzō. On conserve
          // ce registre à tout débit, même pour l'annonce avant la révélation.
          const chosen = l.extra ? 1 : this.speed;
          const rate = l.act === "secret" ? Math.max(chosen, buffer.duration / 2.54) : chosen;
          const source = (this.source = ctx.createBufferSource());
          if (Math.abs(rate - 1) < 0.0001) source.buffer = buffer;
          else {
            const samples = tempo(buffer.getChannelData(0), buffer.sampleRate, rate);
            const paced = ctx.createBuffer(1, samples.length, buffer.sampleRate);
            paced.getChannelData(0).set(samples);
            source.buffer = paced;
          }
          source.connect(ctx.destination);
          source.onended = () => {
            source.disconnect();
            next();
          };
          this.mouth = { start: ctx.currentTime, rate, frames, power, line: l };
          source.start();
          this.speaking(l);
        };
        // Measure from the reveal, including fetch and decoding. The staged
        // line lands with the falling stack and is cancelled by a new cue.
        const wait = (l.delay ?? 0) - (performance.now() - begin);
        if (l.extra && l.delay && wait < -1650) return next();
        if (ctx.state === "running") {
          if (wait > 0) this.timer = window.setTimeout(launch, wait);
          else launch();
        } else {
          this.suspended = launch;
          this.unlock();
        }
      };
      void play().catch(() => {
        if (!ok()) return;
        if (l.extra) return next();
        // Une coupure réseau brève peut toucher un seul bloc. Le cache
        // a déjà écarté la requête échouée.
        void play().catch(fail);
      });
    };
    run(0);
  }
}
