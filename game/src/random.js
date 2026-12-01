// A small seeded random generator (mulberry32), so a screenshot seed always
// stages the same garden.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `table` (an object of {chance}) by weight. */
export function pickWeighted(random, table) {
  let roll = random();
  for (const key of Object.keys(table)) {
    roll -= table[key].chance;
    if (roll <= 0) return key;
  }
  return Object.keys(table)[0];
}
