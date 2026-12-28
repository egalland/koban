import { bank, sampleRate, type Take } from "./foley-bank.ts";

// A single short mono reel. A missing effect never interrupts speech or
// forces a new voice. Never queue a sound while the device is locked.
export class PropAudio {
  private ctx?: AudioContext;
  private out?: GainNode;
  private playing = new Set<AudioBufferSourceNode>();
  private cache?: AudioBuffer;
  private pending?: Promise<void>;
  private nextTry = 0;
  private gain = 0.75;
  private talking = false;
  private active = true;
  get enabled() {
    return this.active;
  }
  setEnabled(on: boolean) {
    this.active = on;
    if (!on) this.silence();
    this.level();
  }
  private level() {
    if (!this.ctx || !this.out) return;
    const dest = this.active ? this.gain * (this.talking ? 0.687 : 1) : 0;
    this.out.gain.setTargetAtTime(dest, this.ctx.currentTime, this.talking ? 0.019 : 0.06);
  }
  setVolume(value: number) {
    this.gain = Math.max(0, Math.min(1, value));
    this.level();
  }
  dialogue(active: boolean) {
    if (this.talking === active) return;
    this.talking = active;
    this.level();
  }
  attach(ctx: AudioContext) {
    if (!this.active) return;
    if (this.ctx !== ctx) {
      this.release();
      this.ctx = ctx;
      this.out = ctx.createGain();
      this.out.gain.value = 0;
      this.out.connect(ctx.destination);
      this.level();
    }
    if (this.cache || this.pending || performance.now() < this.nextTry) return;
    this.nextTry = performance.now() + 4500;
    this.pending = fetch("./sons/objets.wav?v=15", { signal: AbortSignal.timeout(8500) })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.arrayBuffer();
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => {
        if (this.ctx === ctx) this.cache = buffer;
      })
      .catch(() => {})
      .finally(() => {
        if (this.ctx === ctx) this.pending = undefined;
      });
  }
  play = (name: Take, gain: number, rate: number, ahead = 0) => {
    const ctx = this.ctx,
      b = this.cache,
      out = this.out;
    if (!this.active || !ctx || ctx.state !== "running" || !out || document.hidden || this.gain <= 0) return;
    if (!b) {
      this.attach(ctx);
      return;
    }
    const [start, count] = bank[name];
    const player = ctx.createBufferSource(),
      level = ctx.createGain();
    player.buffer = b;
    player.playbackRate.value = rate;
    level.gain.value = gain;
    player.connect(level);
    level.connect(out);
    this.playing.add(player);
    player.onended = () => {
      this.playing.delete(player);
      player.disconnect();
      level.disconnect();
    };
    player.start(ctx.currentTime + ahead, start / sampleRate, count / sampleRate);
  };
  silence() {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const node of this.playing) node.stop(ctx.currentTime + 0.012);
    this.playing.clear();
  }
  release() {
    this.silence();
    this.out?.disconnect();
    this.ctx = undefined;
    this.out = undefined;
    this.pending = undefined;
    this.cache = undefined;
    this.nextTry = 0;
  }
}
