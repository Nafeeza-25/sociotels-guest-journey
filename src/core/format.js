/** Formatting and small helpers shared everywhere. */

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

/** plural(3, 'night') -> "3 nights"; plural(1, 'property', 'properties') -> "1 property" */
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || '';

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/**
 * Deterministic pseudo-random numbers. The demo needs "other guests" and
 * community numbers that look random but are the same on every reload,
 * so they are generated from a seed (FNV-1a hash + mulberry32 generator).
 */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seeded(seedText) {
  let seed = hash(seedText);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
