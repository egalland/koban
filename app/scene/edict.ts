import { rally, titlePose, type Call } from "../../lib/opening";
import type { Box } from "../../lib/placement";
import { series } from "./brush";

import { cutLetters } from "./cuts";

export function inscription(final: boolean) {
  return cutLetters(rally(final));
}

function trace(final: boolean) {
  const { outlines, span } = inscription(final);
  const title = new Path2D();
  for (const entry of outlines)
    for (const path of [entry.form, entry.hole]) {
      if (!path) continue;
      path.forEach(([x, y], i) => {
        if (!i) title.moveTo(x, y);
        else title.lineTo(x, y);
      });
      title.closePath();
    }
  return { title, span };
}

// Streaks of vermilion and gold, with split bristles and two kiku seals.
function crest(c: CanvasRenderingContext2D, x: number) {
  c.save();
  c.translate(x, 128);
  c.fillStyle = "#48110c";
  c.strokeStyle = "#f1b347";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 49, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#ffcc5d";
  for (let i = 0; i < 14; i++) {
    c.rotate(Math.PI / 7);
    c.beginPath();
    c.ellipse(0, -26, 4.7, 14, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#fff6bb";
  c.beginPath();
  c.arc(0, 0, 8, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
export function paintBanner(final: boolean, flat = false) {
  const page = document.createElement("canvas");
  page.width = 2048;
  page.height = 256;
  const c = page.getContext("2d")!,
    r = series(1947);
  const stroke = (x: number, y: number, w: number, h: number, bend: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w * 0.42, y - bend, x + w, y - 4);
    c.lineTo(x + w - 4, y + h - 5);
    c.quadraticCurveTo(x + w * 0.57, y + h - bend, x - 6, y + h);
    c.fill();
  };
  const paint = (left: number, right: number, y: number, h: number, colors: string[], rough: number) => {
    for (let i = 0; i < 180; i++) {
      const v = i / 180;
      const edge = 0.45 + Math.abs(v - 0.5) * 1.12;
      const x = left + r() * rough * edge,
        vary = r() * rough * edge;
      stroke(
        x,
        y + v * h,
        2048 - right - x - vary,
        ((0.6 + r() * 3.8) * h) / 80,
        5 + r() * 17,
        colors[i % colors.length],
      );
    }
  };
  paint(15, 9, 38, 195, ["#1b0e13", "#211018", "#0e0a12", "#291016"], 211);
  paint(20, 25, 48, 164, ["#671510", "#d83a14", "#a4180c", "#9f100c", "#891e0f"], 240);
  paint(64, 68, 64, 139, ["#9a1106", "#ad2014", "#bd2211", "#bb1b09", "#c73014"], 158);
  for (const y of [45, 213])
    for (let i = 0; i < 13; i++) {
      const x = 28 + r() * 158;
      stroke(
        x,
        y + 13 * r(),
        1958 - r() * 118 - x,
        r() * 2.9,
        6 + 12 * r(),
        i % 3 ? "#efb644a8" : "#fff7baa4",
      );
    }
  for (let i = 0; i < 590; i++) {
    const x = r() * 2048,
      y = 5 + r() * 244;
    if (x > 198 && x < 1850 && y > 59 && y < 194) continue;
    c.fillStyle = i % 4 ? "#f6b942" : "#fff4c4";
    c.fillRect(x, y, 0.87 + r() ** 3 * 9, 0.67 + 2.7 * r());
  }
  for (const x of [126, 1922]) crest(c, x);
  const { title, span } = trace(final);
  c.translate(1024, 126);
  c.scale(1626 / span, -1.47);
  c.lineJoin = "round";
  c.fillStyle = "#150a11";
  c.strokeStyle = "#1d0c0b";
  c.lineWidth = 12;
  c.translate(1, -5);
  c.fill(title, "evenodd");
  c.stroke(title);
  if (flat) {
    c.translate(-1, 5);
    for (let y = -6; y <= 0; y += 3) {
      c.save();
      c.translate(0, y);
      c.lineWidth = 5;
      c.strokeStyle = y === 0 ? "#9f4b10" : "#531806";
      c.stroke(title);
      c.restore();
    }
    const gold = c.createLinearGradient(0, -50, 0, 50);
    gold.addColorStop(0, "#e67b13");
    gold.addColorStop(0.33, "#ffcf64");
    gold.addColorStop(0.55, "#ffe99a");
    gold.addColorStop(0.58, "#fff7c9");
    gold.addColorStop(1, "#ffffed");
    c.fillStyle = gold;
    c.fill(title, "evenodd");
    c.lineWidth = 1.6;
    c.strokeStyle = "#fff4b1";
    c.stroke(title);
  }
  return page;
}

export function printCall(c: CanvasRenderingContext2D) {
  let card: HTMLCanvasElement | undefined;
  let previous = false;
  return (boxes: Box[], call?: Call) => {
    if (!call || !boxes.length) return;
    if (!card || previous !== call.final) {
      card = paintBanner(call.final, true);
      previous = call.final;
    }
    const { x, y, w, h, angle } = titlePose(boxes, call);
    c.save();
    c.globalAlpha = call.fade;
    c.translate(x, y);
    c.rotate(-angle);
    c.drawImage(card, -w / 2, -h / 2, w, h);
    c.restore();
  };
}
