import { lineKey, type Line, type Performance } from "./lines";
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
  const r = await fetch("/voix/" + name + "?v=4", { signal: AbortSignal.timeout(6000) });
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
    if (parts.size >= 10) parts.delete(parts.keys().next().value!);
    parts.set(name, data);
  }
  return data;
}

export class Narrator {
  configure(speed: number, voice: string) {
    this.speed = speed;
    this.voice = voice;
  }
  subscribe(speaking: (value: boolean) => void, error: () => void) {
    this.speaking = speaking;
    this.error = error;
  }
  sequence = 0;
  timer = 0;
  active = false;
  reactions = true;
  speed = 1;
  voice = "";
  speaking: (value: boolean) => void = () => {};
  error: () => void = () => {};
  private ctx?: AudioContext;
  private source?: AudioBufferSourceNode;
  private mouth?: { start: number; rate: number; frames: string; power: string; line: Line };
  private utterance?: SpeechSynthesisUtterance;
  private started = 0;
  private suspended?: () => void;

  setReactions(enabled: boolean) {
    this.reactions = enabled;
    if (!enabled && this.mouth?.line.extra) this.source?.stop();
  }
  direction = (): Performance | undefined => {
    const m = this.mouth;
    if (!m || !this.ctx) return;
    const frame = Math.max(0, (this.ctx.currentTime - m.start) * m.rate * 30);
    const k = Math.floor(frame);
    const power = (i: number) => Number.parseInt(m.power[i] || "0", 16) / 15;
    return {
      act: m.line.act,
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
    if (!this.voice && typeof AudioContext !== "undefined") {
      try {
        const ctx = (this.ctx ??= new AudioContext());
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
    this.active = false;
    this.speaking(false);
  }
  release() {
    this.stop();
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
  }
  speak(lines: Line[], waitIfBusy = false) {
    if (waitIfBusy && this.active) return;
    this.stop();
    this.active = true;
    this.unlock();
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
      const l = lines[i];
      if (l?.extra && (!this.reactions || this.voice || !this.ctx)) return run(i + 1);
      if (!l) {
        this.active = false;
        this.speaking(false);
        return;
      }
      const next = () => {
        if (!ok()) return;
        this.mouth = undefined;
        this.source = undefined;
        this.utterance = undefined;
        this.started = 0;
        this.speaking(false);
        this.timer = window.setTimeout(() => run(i + 1), l.gap / this.speed);
      };
      const fallback = () => {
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
            this.started = performance.now();
            this.speaking(true);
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
      if (!ctx || this.voice) return fallback();
      const play = async () => {
        const sheet = await score();
        if (!ok()) return;
        const item = sheet[lineKey(l.text)];
        if (!item) return fallback();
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
          const source = (this.source = ctx.createBufferSource());
          source.buffer = buffer;
          if (l.extra && !this.reactions) {
            next();
            return;
          }
          const chosen = l.speed * this.speed * (1 + (l.pitch - 0.93) * 0.18);
          // La révélation arrive après 2,8 s, même au débit le plus lent.
          const rate = l.act === "secret" ? Math.max(chosen, buffer.duration / 2.54) : chosen;
          source.playbackRate.value = rate;
          source.connect(ctx.destination);
          source.onended = () => {
            source.disconnect();
            next();
          };
          this.mouth = { start: ctx.currentTime, rate, frames, power, line: l };
          source.start();
          this.speaking(true);
        };
        if (ctx.state === "running") launch();
        else {
          this.suspended = launch;
          this.unlock();
        }
      };
      void play().catch(fallback);
    };
    run(0);
  }
}
