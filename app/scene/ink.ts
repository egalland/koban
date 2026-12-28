// A single typesetter for the silk mesh and its illustrated counterpart.
export function writePage(c: CanvasRenderingContext2D, text: string) {
  const lines: string[] = [];
  let size = 68;
  const words = text.replace(/\s+([?!])/g, "\u00a0$1").split(" ");
  for (; size > 19; size -= 2) {
    c.font = "bold " + size + "px Georgia, serif";
    lines.length = 0;
    let s = "";
    for (const word of words) {
      const next = s ? s + " " + word : word;
      if (s && c.measureText(next).width > 454) {
        lines.push(s);
        s = word;
      } else s = next;
    }
    lines.push(s);
    if (lines.length * size * 1.08 <= 504 && lines.every((l) => c.measureText(l).width <= 476)) break;
  }
  c.fillStyle = "#281918";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const step = size * 1.08;
  lines.forEach((s, i) => c.fillText(s, 320, 456 + step * (i - (lines.length - 1) / 2), 468));
}
