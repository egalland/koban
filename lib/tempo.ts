// WSOLA mono. L’horloge de lecture reste à 1. On raccourcit ou on étire
// les répliques en superposant des cycles voisins à la même phase sonore.
export function tempo(input: Float32Array, hz: number, speed: number): Float32Array {
  if (!Number.isFinite(speed) || speed <= 0 || Math.abs(speed - 1) < 0.0001 || !input.length) return input;
  const length = Math.max(1, Math.round(input.length / speed));
  const result = new Float32Array(length);
  const hop = Math.round(hz * 0.023);
  const span = Math.round(hz * 0.01);
  const stride = Math.max(1, Math.floor(hz / 7200));
  const fade = new Float32Array(hop);
  for (let i = 0; i < hop; i++) fade[i] = 0.5 - 0.5 * Math.cos((Math.PI * i) / hop);
  const n = input.length;
  result.set(input.subarray(0, Math.min(length, hop * 2)));
  let previous = 0;
  for (let offset = hop; offset < length - hop; offset += hop) {
    const target = Math.round(offset * speed);
    const lo = Math.max(0, previous + Math.floor(hop * 0.24), target - span);
    const hi = Math.min(n - hop, target + span);
    if (hi < lo) break;
    let norm = 0;
    for (let i = 0; i < hop; i += stride) norm += result[offset + i] ** 2;
    let best = Math.min(hi, Math.max(lo, target)),
      score = -Infinity;
    if (norm > 0.00002) {
      const candidate = (pos: number) => {
        let dot = 0,
          power = 0;
        for (let i = 0; i < hop; i += stride) {
          const a = input[pos + i];
          dot += a * result[offset + i];
          power += a * a;
        }
        // Favoriser le point prévu plutôt qu’une syllabe voisine.
        const cost = dot / Math.sqrt(1e-14 + norm * power) - 0.145 * ((pos - target) / span) ** 2;
        if (cost > score) {
          best = pos;
          score = cost;
        }
      };
      const coarse = stride;
      for (let pos = lo; pos <= hi; pos += coarse) candidate(pos);
      const center = best;
      if (coarse > 1)
        for (let pos = Math.max(lo, center - coarse + 1); pos <= Math.min(hi, center + coarse - 1); pos++)
          candidate(pos);
    }
    for (let i = 0; i < hop; i++) result[offset + i] += fade[i] * (input[best + i] - result[offset + i]);
    const next = Math.min(2 * hop, length - offset, n - best);
    if (next > hop) result.set(input.subarray(best + hop, best + next), offset + hop);
    previous = best;
  }
  return result;
}
