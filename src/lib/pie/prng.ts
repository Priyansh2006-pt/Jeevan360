/**
 * Deterministic Mulberry32 PRNG for reproducible synthetic experiments.
 */
export interface SeededRng {
  next: () => number; // [0, 1)
  nextInt: (min: number, max: number) => number;
  nextNormal: (mean?: number, stdDev?: number) => number;
  nextBool: (probability: number) => boolean;
  pickWeighted: <T>(items: readonly { item: T; weight: number }[]) => T;
}

export function createSeededRng(seed: number): SeededRng {
  let state = (Math.floor(seed) >>> 0) || 1;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const nextInt = (min: number, max: number) => {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    return Math.floor(next() * (hi - lo + 1)) + lo;
  };

  const nextNormal = (mean = 0, stdDev = 1) => {
    const u1 = Math.max(1e-12, next());
    const u2 = next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * stdDev;
  };

  const nextBool = (probability: number) => next() < probability;

  const pickWeighted = <T,>(items: readonly { item: T; weight: number }[]): T => {
    const total = items.reduce((s, x) => s + x.weight, 0);
    let r = next() * total;
    for (const entry of items) {
      r -= entry.weight;
      if (r <= 0) return entry.item;
    }
    return items[items.length - 1].item;
  };

  return { next, nextInt, nextNormal, nextBool, pickWeighted };
}
