import type { Box } from "./placement.ts";
export const rally = (last: boolean) => (last ? "TOUT OU RIEN !" : "À VOUS DE MISER !");
export type Call = { age: number; final: boolean; quiet: boolean; fade: number };
export const callLength = (final: boolean) => (final ? 2.19 : 1.77);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Share one clock between the lacquered stage and the illustrated renderer.
// A new pile or a hand immediately clears the voice's title from the table.
export function callAt(age: number, final: boolean, quiet: boolean, usedAt = Infinity): Call | undefined {
  if (!Number.isFinite(age)) return;
  const end = callLength(final);
  const out = Math.min(end - age, usedAt + (quiet ? 0 : 0.13) - age);
  if (age < 0 || out <= 0) return;
  return { age, final, quiet, fade: quiet ? 1 : Math.min(clamp(age / 0.077), clamp(out / 0.221)) };
}

// The letters only occupy the trap doors themselves, including when a
// phone wraps the board. Leave all answer labels and the reserve untouched.
export function titlePose(boxes: Box[], call: Call) {
  const first = boxes[0];
  const row = boxes.filter((b) => Math.abs(b.y - first.y) < 3);
  const left = Math.min(...row.map((b) => b.x));
  const right = Math.max(...row.map((b) => b.x + b.w));
  const h = Math.min(...row.map((b) => b.h));
  const width = Math.min(right - left, h * 12.6);
  const height = Math.min(h * 0.966, width * 0.163);
  const { age, final, quiet } = call;
  const exit = quiet ? 0 : clamp(1 - (callLength(final) - age) / 0.292) ** 2;
  const enter = quiet ? 1 : 1 - (1 - clamp(age / 0.257)) ** 4;
  const scale = quiet
    ? 1
    : 1 + 0.122 * (1 - enter) + 0.046 * Math.exp(-age * 10) * Math.sin(age * 31) - 0.037 * exit;
  return {
    x: (left + right) * 0.5 + width * (0.092 * exit - 0.057 * (1 - enter)),
    y: first.y + h * 0.5,
    w: width * scale,
    h: height * scale,
    pitch: quiet ? 0.246 : 0.258 + 0.811 * (1 - enter) - 0.323 * exit + 0.042 * Math.cos(age * 4.4),
    angle: quiet ? 0.008 : 0.009 + 0.013 * (1 - enter) - 0.011 * exit,
    gleam: quiet ? -2 : -1.04 + 1.86 * age,
  };
}
