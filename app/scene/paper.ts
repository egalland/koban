import { reflection, sweep } from "../../lib/lighting";
import { printCall } from "./edict";
import { shaftLining, dust } from "./shaft";
import type { Box, Draw } from "../../lib/placement";
export function paper(canvas: HTMLCanvasElement, wake: () => void): Draw {
  const ctx = canvas.getContext("2d")!;
  const title = printCall(ctx);
  let lining: HTMLCanvasElement | undefined;
  const texture = new Image(),
    coin = new Image();
  texture.onload = wake;
  coin.onload = wake;
  texture.src = "./trappes.webp";
  coin.src = "./koban-or.webp";
  let logicalWidth = 1;
  let pits: Box[] = [],
    bank: Box | undefined;
  canvas.dataset.render = "2d";
  const rect = (b: Box, c: string, i = 0) => {
    ctx.fillStyle = c;
    ctx.fillRect(b.x + i, b.y + i, b.w - 2 * i, b.h - 2 * i);
  };
  const gloss = (b: Box, focus: number, bank = false) => {
    const x = b.x + (focus - 0.43) * b.w * 0.23;
    const gradient = ctx.createLinearGradient(x, b.y, x + b.w * 0.95, b.y - 0.17 * b.h);
    const low = bank ? "#e190650c" : "#a2c6ff07",
      high = bank ? "#faaa5d1d" : "#a2ccff2a";
    for (const [u, c] of [
      [0, low],
      [0.16, high],
      [0.19, low],
      [0.2, high],
      [0.28, low],
      [0.8, low],
      [0.85, high],
      [0.92, low],
    ] as const)
      gradient.addColorStop(u, c);
    return gradient;
  };
  return {
    resize(w, h, rects, reserve, ratio) {
      logicalWidth = w;
      pits = rects;
      bank = reserve;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.imageSmoothingQuality = "high";
    },
    render(frame) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pits.forEach((b, i) => {
        const edge = Math.max(2, Math.min(6, b.w * 0.024));
        rect(b, "#421a14");
        rect(b, i === frame.hover ? "#fff0ab" : i === frame.winning ? "#94e6b9" : "#d3a454", edge * 0.36);
        rect(b, "#32191a", edge);
        rect(b, "#724826", edge + 2);
        rect(b, "#18111f", edge + 3);
        rect(b, "#0e0a12", edge * 2 + 3);
        const w = b.w / 2 - edge * 1.72,
          h = b.h - edge * 3;
        const opening = frame.doors[i];
        const t = Math.cos(opening * 1.535);
        if (opening > 0) {
          const x = b.x + edge * 1.5,
            y = b.y + edge * 1.5,
            width = b.w - 3 * edge;
          ctx.globalAlpha = 0.1 + 0.9 * opening;
          ctx.drawImage((lining ??= shaftLining()), x, y, width, h);
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#ffc06d";
          dust(frame.time, i, (u, v, size) => {
            const r = Math.min(3, h / 46) * size;
            ctx.fillRect(x + u * width - 0.75 * r, y + v * h - 0.35 * r, 1.5 * r, 0.7 * r);
          });
        }
        const lacquer = gloss(b, frame.focus ?? 0.43);
        const tw = texture.naturalWidth / 4,
          th = texture.naturalHeight / 2;
        for (const j of [0, 1]) {
          const x = j ? b.x + b.w - edge * 1.5 - w * t : b.x + edge * 1.5;
          if (tw)
            ctx.drawImage(
              texture,
              ((i % 2) * 2 + j) * tw,
              i > 1 ? th : 0,
              tw,
              th,
              x,
              b.y + edge * 1.5,
              w * t,
              h,
            );
          if (frame.occupied?.[i]) {
            ctx.fillStyle = "#130c1f48";
            ctx.fillRect(x, b.y + 1.5 * edge, w * t, h);
          }
          ctx.fillStyle = lacquer;
          ctx.fillRect(x, b.y + 1.5 * edge, w * t, h);
          if (opening > 0) {
            ctx.fillStyle = `rgba(4,2,8,${opening * 0.68})`;
            ctx.fillRect(x, b.y + edge * 1.5, w * t, h);
          }
          ctx.strokeStyle = "#af762f";
          ctx.strokeRect(x, b.y + 1.5 * edge, w * t, h);
          for (const y of [0.274, 0.726]) {
            const l = j ? b.x + b.w - edge * 2.41 : b.x + edge * 0.51;
            ctx.fillStyle = "#7e461b";
            ctx.fillRect(l, b.y + b.h * y - edge * 1.77, edge * 2, edge * 3.54);
            ctx.fillStyle = "#f1ce7b";
            ctx.fillRect(l + 0.72, b.y + b.h * y - edge * 1.523, edge * 1.23, edge * 3.046);
          }
        }
      });
      if (bank) {
        rect(bank, "#371818");
        rect(bank, "#bc874a", 2);
        rect(bank, "#331e21", 4);
        ctx.fillStyle = gloss(bank, frame.focus ?? 0.43, true);
        ctx.fillRect(bank.x + 4, bank.y + 4, bank.w - 8, bank.h - 8);
        ctx.fillStyle = "#9f632f";
        for (let i = 1; i < 10; i++) ctx.fillRect(bank.x + (bank.w * i) / 10, bank.y + 7, 1, bank.h - 14);
      }
      if (coin.naturalWidth) {
        for (const c of frame.coins) {
          const image = reflection(c, pits, frame.doors, bank);
          if (!image) continue;
          ctx.save();
          ctx.beginPath();
          ctx.rect(image.left, image.top, image.right - image.left, image.bottom - image.top);
          ctx.clip();
          ctx.translate(image.x, image.y);
          ctx.rotate(c.angle);
          ctx.scale(1, -0.54);
          ctx.beginPath();
          ctx.ellipse(0, 0, c.w * 0.485, c.w * 0.804, 0, 0, 2 * Math.PI);
          ctx.clip();
          ctx.globalAlpha = image.opacity * 0.71;
          ctx.drawImage(coin, -c.w * 0.573, -c.w * 0.867, c.w * 1.146, c.w * 1.734);
          ctx.restore();
        }
      }
      const glint = sweep(frame.time);
      for (const c of frame.coins.slice().sort((a, b) => a.layer - b.layer)) {
        ctx.save();
        ctx.globalAlpha = c.shade;
        // The oval turns in its own plane before the whole coin pitches,
        // in the same order used for picking and WebGL projection.
        ctx.translate(c.x, c.y + 0.067 * c.w * Math.sin(c.tilt));
        ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(c.tilt))));
        ctx.rotate(-c.angle);
        ctx.shadowColor = "#140a08";
        ctx.shadowOffsetY = 3;
        ctx.shadowBlur = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, c.w * 0.5, c.w * 0.818, 0, 0, 2 * Math.PI);
        ctx.fillStyle = "#e8aa2f";
        ctx.fill();
        ctx.clip();
        if (coin.naturalWidth) ctx.drawImage(coin, -c.w * 0.573, -c.w * 0.867, c.w * 1.146, c.w * 1.734);
        if (c.occlusion) {
          ctx.fillStyle = "rgba(53,16,2," + c.occlusion * 0.65 * (1 - c.float) + ")";
          ctx.fillRect(-c.w, -c.w, c.w * 2, c.w * 2);
        }
        const dx = c.x / logicalWidth - glint;
        if (Math.abs(dx) < 0.082) {
          ctx.fillStyle = "rgba(255,235,136," + 0.353 * (1 - Math.abs(dx) / 0.082) + ")";
          ctx.fillRect(-c.w, -c.w, c.w * 2, c.w * 2);
        }
        ctx.restore();
      }
      title(pits, frame.call);
      canvas.dataset.ready = "true";
    },
    close() {
      texture.onload = null;
      coin.onload = null;
    },
  };
}
