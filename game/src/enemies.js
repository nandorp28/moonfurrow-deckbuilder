// enemies.js — 16 garden horrors across 3 acts. Each enemy cycles a pattern
// of intents; combat.js telegraphs the next intent with its numbers so the
// player plans around it. Intent kinds: attack, multi, block, buff, curse
// (adds Wither to the player), drain (attack + heal), summon is folded into
// boss phases.
'use strict';

const ENEMY_POOL = [
  { id: 'aphid-swarm', name: 'Aphid Swarm', act: 1, hp: 24, glyph: '🐜', hue: 95, pattern: [
    { kind: 'attack', amount: 6 }, { kind: 'multi', amount: 3, hits: 3 }, { kind: 'buff', amount: 2 } ] },
  { id: 'mildew-mound', name: 'Mildew Mound', act: 1, hp: 34, glyph: '🦠', hue: 150, pattern: [
    { kind: 'block', amount: 10 }, { kind: 'attack', amount: 9 }, { kind: 'curse', amount: 3 } ] },
  { id: 'sawfly', name: 'Sawfly Matron', act: 1, hp: 28, glyph: '🪰', hue: 45, pattern: [
    { kind: 'attack', amount: 8 }, { kind: 'attack', amount: 8 }, { kind: 'multi', amount: 4, hits: 2 } ] },
  { id: 'bindweed', name: 'Bindweed Strangler', act: 1, hp: 40, glyph: '🌿', hue: 120, pattern: [
    { kind: 'attack', amount: 7 }, { kind: 'curse', amount: 2 }, { kind: 'attack', amount: 12 } ] },
  { id: 'crow-warden', name: 'Crow Warden', act: 1, hp: 32, glyph: '🐦‍⬛', hue: 260, pattern: [
    { kind: 'multi', amount: 3, hits: 2 }, { kind: 'attack', amount: 11 }, { kind: 'block', amount: 8 } ] },
  { id: 'slug-king', name: 'The Slug King', act: 1, hp: 78, glyph: '🐌', hue: 80, elite: true, pattern: [
    { kind: 'attack', amount: 13 }, { kind: 'block', amount: 14 }, { kind: 'drain', amount: 10 }, { kind: 'attack', amount: 16 } ] },
  { id: 'glass-wasp', name: 'Glass Wasp', act: 2, hp: 38, glyph: '🐝', hue: 50, pattern: [
    { kind: 'multi', amount: 5, hits: 2 }, { kind: 'attack', amount: 10 }, { kind: 'buff', amount: 3 } ] },
  { id: 'rust-blight', name: 'Rust Blight', act: 2, hp: 52, glyph: '🍂', hue: 25, pattern: [
    { kind: 'curse', amount: 4 }, { kind: 'attack', amount: 12 }, { kind: 'block', amount: 12 } ] },
  { id: 'mole-prophet', name: 'Mole Prophet', act: 2, hp: 46, glyph: '🦫', hue: 30, pattern: [
    { kind: 'attack', amount: 9 }, { kind: 'drain', amount: 8 }, { kind: 'attack', amount: 15 } ] },
  { id: 'nettle-knight', name: 'Nettle Knight', act: 2, hp: 58, glyph: '🛡', hue: 110, pattern: [
    { kind: 'block', amount: 16 }, { kind: 'attack', amount: 14 }, { kind: 'multi', amount: 6, hits: 2 } ] },
  { id: 'foxglove-witch', name: 'Foxglove Witch', act: 2, hp: 44, glyph: '🦊', hue: 300, pattern: [
    { kind: 'curse', amount: 3 }, { kind: 'attack', amount: 13 }, { kind: 'buff', amount: 3 } ] },
  { id: 'hail-golem', name: 'Hail Golem', act: 2, hp: 105, glyph: '🧊', hue: 200, elite: true, pattern: [
    { kind: 'attack', amount: 18 }, { kind: 'block', amount: 20 }, { kind: 'multi', amount: 7, hits: 3 } ] },
  { id: 'eclipse-moth', name: 'Eclipse Moth', act: 3, hp: 62, glyph: '🦋', hue: 280, pattern: [
    { kind: 'multi', amount: 6, hits: 3 }, { kind: 'curse', amount: 4 }, { kind: 'attack', amount: 17 } ] },
  { id: 'root-revenant', name: 'Root Revenant', act: 3, hp: 84, glyph: '💀', hue: 90, pattern: [
    { kind: 'drain', amount: 13 }, { kind: 'attack', amount: 19 }, { kind: 'block', amount: 18 } ] },
  { id: 'drought-herald', name: 'Herald of Drought', act: 3, hp: 72, glyph: '🏜', hue: 40, elite: true, pattern: [
    { kind: 'attack', amount: 16 }, { kind: 'buff', amount: 4 }, { kind: 'multi', amount: 8, hits: 2 }, { kind: 'curse', amount: 5 } ] },
  { id: 'the-unwatered', name: 'THE UNWATERED', act: 3, hp: 190, glyph: '🌵', hue: 350, boss: true, pattern: [
    { kind: 'attack', amount: 20 }, { kind: 'multi', amount: 8, hits: 3 }, { kind: 'curse', amount: 5 },
    { kind: 'block', amount: 24 }, { kind: 'drain', amount: 16 }, { kind: 'attack', amount: 26 } ] },
];

function enemiesForAct(act, eliteOnly) {
  return ENEMY_POOL.filter((e) => e.act === act && !e.boss && Boolean(e.elite) === Boolean(eliteOnly));
}

function bossForAct(act) {
  if (act >= 3) return ENEMY_POOL.find((e) => e.boss);
  const elites = enemiesForAct(act, true);
  return elites[0];
}

function intentLabel(intent, strength) {
  const bonus = strength || 0;
  if (intent.kind === 'attack') return '⚔ Intent: Attack ' + (intent.amount + bonus);
  if (intent.kind === 'multi') return '⚔ Intent: Attack ' + (intent.amount + bonus) + '×' + intent.hits;
  if (intent.kind === 'block') return '⛨ Intent: Block ' + intent.amount;
  if (intent.kind === 'buff') return '☀ Intent: Buff +' + intent.amount + ' Strength';
  if (intent.kind === 'curse') return '☠ Intent: Wither ' + intent.amount + ' on you';
  if (intent.kind === 'drain') return '🩸 Intent: Drain ' + (intent.amount + bonus);
  return 'Intent: ???';
}
