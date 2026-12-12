// state.js — one run of MOONFURROW: seed, deck, relics, map position, and
// the counters the victory screen reports. Permadeath: HP reaching 0 ends
// the run; a new run starts from a fresh seed.
'use strict';

let nextCardUid = 1;

function makeCardInstance(cardId, upgraded) {
  return { uid: nextCardUid++, id: cardId, upgraded: Boolean(upgraded) };
}

function newRun(seedText) {
  const seed = seedText || randomSeedText();
  const run = {
    seed,
    rng: makeRng(seed),
    act: 1,
    roomsCleared: 0,
    hp: 72,
    maxHp: 72,
    gold: 99,
    deck: STARTER_DECK_IDS.map((id) => makeCardInstance(id)),
    relics: [],
    mapRows: null,
    currentNodeId: null,
    visitedIds: [],
    carriedBloom: 0,
    stats: { kills: 0, cardsPlayed: 0, harvests: 0, goldEarned: 0, damageDealt: 0 },
  };
  run.mapRows = generateActMap(run.rng, run.act);
  return run;
}

function hasRelic(run, relicId) {
  return run.relics.includes(relicId);
}

function gainRelic(run, relicId) {
  if (!hasRelic(run, relicId)) run.relics.push(relicId);
  if (relicId === 'oak-heart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
}

function unownedRelics(run) {
  return RELIC_POOL.filter((relic) => !hasRelic(run, relic.id));
}

function healRun(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

function advanceToNextAct(run) {
  run.act += 1;
  run.currentNodeId = null;
  run.visitedIds = [];
  run.mapRows = generateActMap(run.rng, run.act);
  healRun(run, Math.floor(run.maxHp * 0.3));
}

function runSummaryLine(run) {
  return 'Act ' + run.act + ' · Room ' + (run.roomsCleared + 1) +
    ' · Deck ' + run.deck.length + ' cards · Seed ' + run.seed;
}
