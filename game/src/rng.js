// rng.js — seeded randomness. A run seed (shown on screen) drives every
// shuffle, map and reward, so any run can be replayed exactly.
'use strict';

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedText) {
  let state = hashSeed(String(seedText)) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

function rngInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function rngShuffle(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function randomSeedText() {
  const words = ['MOON', 'FURROW', 'DEW', 'THORN', 'BLOOM', 'DUSK', 'SEED', 'ROOT'];
  const pick = () => words[Math.floor(Math.random() * words.length)];
  return pick() + '-' + pick() + '-' + Math.floor(100 + Math.random() * 900);
}
