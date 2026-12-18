// Deterministic seeded random number generator (mulberry32).
// The same seed always produces the same shuffle, so a duel can be
// replayed exactly and screenshot states are stable.

export function makeRng(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

export function intBetween(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}
