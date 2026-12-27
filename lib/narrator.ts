import type { Board } from "./types";
import { amount } from "./types";

export type Line = { text: string; speed: number; pitch: number; gap: number };
const phrase = (text: string, speed = 1, pitch = 0.87, gap = 250): Line => ({ text, speed, pitch, gap });
export const welcome = [
  phrase("Bienvenue au dojo.", 0.91, 0.86, 420),
  phrase("On me nomme Maître Guènzo.", 0.98, 0.83, 450),
  phrase("Huit questions pour sauver ton or.", 1, 0.94, 450),
  phrase("Enfin… si tu en es capable !", 0.94, 0.97),
];
export function reading(g: Board, solo: boolean): Line[] {
  if (g.phase === "lobby")
    return [phrase("Le dojo est ouvert.", 0.94), phrase("Réunis ton équipe. Je prépare les trappes.", 1.03)];
  if (g.phase === "theme")
    return [
      phrase(g.n === 8 ? "La finale !" : "Question numéro " + g.n + ".", 0.94, 0.85, 360),
      phrase(g.quip, 1.03, 0.96, 340),
      phrase(g.themes[0] + "…", 0.93, 0.98, 310),
      phrase("ou… " + g.themes[1] + " ?", 0.92, 0.84),
    ];
  if (g.phase === "suspense") return [phrase("La bonne réponse est…", 0.88, 0.8, 650)];
  if (g.phase === "think" || g.phase === "bet")
    return [
      phrase(g.question, 1.02, 0.92, 480),
      ...g.options.map((o, i) =>
        phrase(
          i === g.options.length - 1 ? "Ou bien… " + o + " ?" : o + ".",
          0.99,
          i === g.options.length - 1 ? 0.82 : 0.94,
          260,
        ),
      ),
    ];
  return [
    phrase("La réponse " + String.fromCharCode(65 + g.correct) + " !", 0.96, 0.98, 230),
    phrase(g.options[g.correct] + " !", 0.92, 1, 430),
    phrase(g.quip, 1.04, 0.94, 420),
    ...(g.won
      ? [phrase((solo ? "Tu gardes " : "Vous gardez ") + amount(g.won) + " kobanes.", 1, 0.87, 400)]
      : []),
    phrase(g.fact, 1.03, 0.88),
  ];
}
export const mise = (last: boolean) => [
  phrase(last ? "Une seule réponse. Tout, ou rien !" : "À vous de miser !", 1.08, 0.96),
];
export const hurry = [phrase("Cinq secondes !", 1.13, 1.04)];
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
export class Narrator {
  sequence = 0;
  timer = 0;
  active = false;
  speed = 1;
  voice = "";
  speaking: (value: boolean) => void = () => {};
  error: () => void = () => {};
  stop() {
    ++this.sequence;
    window.clearTimeout(this.timer);
    if (this.active && "speechSynthesis" in window) window.speechSynthesis.cancel();
    this.active = false;
    this.speaking(false);
  }
  speak(lines: Line[], waitIfBusy = false) {
    if (waitIfBusy && this.active) return;
    this.stop();
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      this.error();
      return;
    }
    const current = this.sequence;
    this.active = true;
    const run = (i: number) => {
      if (current !== this.sequence) return;
      if (i >= lines.length) {
        this.active = false;
        this.speaking(false);
        return;
      }
      const l = lines[i];
      const list = frenchVoices();
      const voice = list.find((v) => v.name === this.voice) || list[0];
      const u = new SpeechSynthesisUtterance(
        l.text
          .replace(/[\u202f\u00a0](?=\d)/g, "")
          .replace(/kōbans?/gi, "kobane")
          .replace(/shōgun/gi, "chogoune"),
      );
      if (voice) u.voice = voice;
      u.lang = voice?.lang || "fr-FR";
      u.pitch = l.pitch;
      u.rate = l.speed * this.speed;
      u.onstart = () => {
        if (current === this.sequence) this.speaking(true);
      };
      u.onend = () => {
        if (current === this.sequence) {
          this.speaking(false);
          this.timer = window.setTimeout(() => run(i + 1), l.gap / this.speed);
        }
      };
      u.onerror = (e) => {
        if (current === this.sequence && e.error !== "canceled" && e.error !== "interrupted") {
          this.active = false;
          this.speaking(false);
          this.error();
        }
      };
      try {
        window.speechSynthesis.speak(u);
      } catch {
        this.active = false;
        this.error();
      }
    };
    run(0);
  }
}
