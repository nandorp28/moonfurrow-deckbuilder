// cards.js — the 54-card pool of MOONFURROW. Every card is data: a cost, a
// rarity, a kind, legible rules text, and an fx bag that combat.js resolves.
// The garden loop: Seed cards plant Bloom, Rites feed it, Harvest cards
// cash Bloom in for damage, healing and gold.
'use strict';

const CARD_POOL = [
  // Starter cards (the opening deck is built from these)
  { id: 'moonseed-strike', name: 'Moonseed Strike', cost: 1, rarity: 'starter', kind: 'Seed', icon: '☾', text: 'Deal 6 damage. Plant 1 Bloom.', fx: { dmg: 6, bloom: 1 } },
  { id: 'furrow-guard', name: 'Furrow Guard', cost: 1, rarity: 'starter', kind: 'Guard', icon: '⛨', text: 'Gain 7 Block.', fx: { block: 7 } },
  { id: 'dew-sip', name: 'Dew Sip', cost: 0, rarity: 'starter', kind: 'Rite', icon: '💧', text: 'Draw 1 card. Plant 1 Bloom.', fx: { draw: 1, bloom: 1 } },
  { id: 'thorn-prick', name: 'Thorn Prick', cost: 1, rarity: 'starter', kind: 'Strike', icon: '✦', text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 } },

  // Common cards
  { id: 'sickle-arc', name: 'Sickle Arc', cost: 1, rarity: 'common', kind: 'Strike', icon: '🌙', text: 'Deal 8 damage.', fx: { dmg: 8 } },
  { id: 'hedge-wall', name: 'Hedge Wall', cost: 1, rarity: 'common', kind: 'Guard', icon: '🌿', text: 'Gain 9 Block.', fx: { block: 9 } },
  { id: 'scatter-sow', name: 'Scatter Sow', cost: 1, rarity: 'common', kind: 'Seed', icon: '✿', text: 'Plant 3 Bloom.', fx: { bloom: 3 } },
  { id: 'pale-harvest', name: 'Pale Harvest', cost: 1, rarity: 'common', kind: 'Harvest', icon: '🌾', text: 'Deal 3 damage per Bloom. Lose all Bloom.', fx: { harvest: 3 } },
  { id: 'root-snare', name: 'Root Snare', cost: 1, rarity: 'common', kind: 'Rite', icon: '🪢', text: 'Apply 2 Weak. Deal 3 damage.', fx: { weak: 2, dmg: 3 } },
  { id: 'lantern-flare', name: 'Lantern Flare', cost: 1, rarity: 'common', kind: 'Rite', icon: '🏮', text: 'Apply 2 Exposed. Draw 1 card.', fx: { exposed: 2, draw: 1 } },
  { id: 'briar-skin', name: 'Briar Skin', cost: 1, rarity: 'common', kind: 'Guard', icon: '🌵', text: 'Gain 5 Block and 3 Thorns.', fx: { block: 5, thorn: 3 } },
  { id: 'wither-spores', name: 'Wither Spores', cost: 1, rarity: 'common', kind: 'Rite', icon: '🍄', text: 'Apply 4 Wither.', fx: { wither: 4 } },
  { id: 'night-watering', name: 'Night Watering', cost: 1, rarity: 'common', kind: 'Rite', icon: '🪣', text: 'Plant 2 Bloom. Draw 1 card.', fx: { bloom: 2, draw: 1 } },
  { id: 'spade-swing', name: 'Spade Swing', cost: 2, rarity: 'common', kind: 'Strike', icon: '⛏', text: 'Deal 14 damage.', fx: { dmg: 14 } },
  { id: 'moss-cushion', name: 'Moss Cushion', cost: 0, rarity: 'common', kind: 'Guard', icon: '🟢', text: 'Gain 4 Block.', fx: { block: 4 } },
  { id: 'firefly-jar', name: 'Firefly Jar', cost: 0, rarity: 'common', kind: 'Rite', icon: '🫙', text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: true } },
  { id: 'glean', name: 'Glean', cost: 1, rarity: 'common', kind: 'Harvest', icon: '🧺', text: 'Gain 6 gold per 2 Bloom. Lose all Bloom.', fx: { harvestGold: 3 } },
  { id: 'pruning-shears', name: 'Pruning Shears', cost: 1, rarity: 'common', kind: 'Strike', icon: '✂', text: 'Deal 5 damage. Apply 2 Wither.', fx: { dmg: 5, wither: 2 } },
  { id: 'compost-heap', name: 'Compost Heap', cost: 1, rarity: 'common', kind: 'Rite', icon: '🍂', text: 'Heal 4. Plant 1 Bloom.', fx: { heal: 4, bloom: 1 } },
  { id: 'shade-cloth', name: 'Shade Cloth', cost: 2, rarity: 'common', kind: 'Guard', icon: '🧵', text: 'Gain 14 Block.', fx: { block: 14 } },

  // Uncommon cards
  { id: 'moonpetal-blade', name: 'Moonpetal Blade', cost: 1, rarity: 'uncommon', kind: 'Strike', icon: '🌸', text: 'Deal 7 damage, +2 per Bloom.', fx: { dmg: 7, dmgPerBloom: 2 } },
  { id: 'double-furrow', name: 'Double Furrow', cost: 2, rarity: 'uncommon', kind: 'Seed', icon: '〰', text: 'Plant 4 Bloom. Draw 2 cards.', fx: { bloom: 4, draw: 2 } },
  { id: 'golden-scythe', name: 'Golden Scythe', cost: 2, rarity: 'uncommon', kind: 'Harvest', icon: '⚜', text: 'Deal 5 damage per Bloom to ALL. Lose all Bloom.', fx: { harvest: 5, aoe: true } },
  { id: 'thorn-hedge', name: 'Thorn Hedge', cost: 2, rarity: 'uncommon', kind: 'Guard', icon: '🌹', text: 'Gain 10 Block and 5 Thorns.', fx: { block: 10, thorn: 5 } },
  { id: 'owl-omen', name: 'Owl Omen', cost: 1, rarity: 'uncommon', kind: 'Rite', icon: '🦉', text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaust: true } },
  { id: 'sunpower-tonic', name: 'Sunpower Tonic', cost: 1, rarity: 'uncommon', kind: 'Rite', icon: '☀', text: 'Gain 2 Sunpower (attacks deal +2).', fx: { power: 2 } },
  { id: 'grave-mulch', name: 'Grave Mulch', cost: 1, rarity: 'uncommon', kind: 'Rite', icon: '🪦', text: 'Apply 6 Wither. Heal 3.', fx: { wither: 6, heal: 3 } },
  { id: 'crescent-volley', name: 'Crescent Volley', cost: 2, rarity: 'uncommon', kind: 'Strike', icon: '🌜', text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5, aoe: true } },
  { id: 'glasshouse', name: 'Glasshouse', cost: 2, rarity: 'uncommon', kind: 'Guard', icon: '🪟', text: 'Gain 8 Block. Plant 3 Bloom.', fx: { block: 8, bloom: 3 } },
  { id: 'blood-irrigation', name: 'Blood Irrigation', cost: 0, rarity: 'uncommon', kind: 'Rite', icon: '🩸', text: 'Lose 3 HP. Gain 2 Energy. Exhaust.', fx: { selfDmg: 3, energy: 2, exhaust: true } },
  { id: 'twin-sickles', name: 'Twin Sickles', cost: 2, rarity: 'uncommon', kind: 'Strike', icon: '⚔', text: 'Deal 6 damage three times.', fx: { dmg: 6, hits: 3 } },
  { id: 'pollinator', name: 'Pollinator', cost: 1, rarity: 'uncommon', kind: 'Seed', icon: '🐝', text: 'Plant 2 Bloom. Gain 1 Energy next turn.', fx: { bloom: 2, energyNext: 1 } },
  { id: 'frost-row', name: 'Frost Row', cost: 1, rarity: 'uncommon', kind: 'Rite', icon: '❄', text: 'Apply 3 Weak to ALL enemies.', fx: { weak: 3, aoe: true } },
  { id: 'harvest-feast', name: 'Harvest Feast', cost: 2, rarity: 'uncommon', kind: 'Harvest', icon: '🍎', text: 'Heal 3 per Bloom. Lose all Bloom.', fx: { harvestHeal: 3 } },
  { id: 'rootbound', name: 'Rootbound', cost: 1, rarity: 'uncommon', kind: 'Rite', icon: '🌳', text: 'Apply 3 Exposed and 3 Weak.', fx: { exposed: 3, weak: 3 } },
  { id: 'seed-vault', name: 'Seed Vault', cost: 1, rarity: 'uncommon', kind: 'Seed', icon: '🔐', text: 'Plant 2 Bloom. Draw 2 cards.', fx: { bloom: 2, draw: 2 } },
  { id: 'bramble-lash', name: 'Bramble Lash', cost: 1, rarity: 'uncommon', kind: 'Strike', icon: '🌀', text: 'Deal 4 damage. Gain 2 Thorns.', fx: { dmg: 4, thorn: 2 } },
  { id: 'dewfall', name: 'Dewfall', cost: 2, rarity: 'uncommon', kind: 'Rite', icon: '🌧', text: 'Draw 2 cards. Gain 6 Block.', fx: { draw: 2, block: 6 } },

  // Rare cards
  { id: 'eclipse-bloom', name: 'Eclipse Bloom', cost: 3, rarity: 'rare', kind: 'Seed', icon: '🌚', text: 'Plant 8 Bloom. Draw 2 cards.', fx: { bloom: 8, draw: 2 } },
  { id: 'reapers-moon', name: "Reaper's Moon", cost: 3, rarity: 'rare', kind: 'Harvest', icon: '🌕', text: 'Deal 8 damage per Bloom. Lose all Bloom.', fx: { harvest: 8 } },
  { id: 'ancient-oak', name: 'Ancient Oak', cost: 3, rarity: 'rare', kind: 'Guard', icon: '🌲', text: 'Gain 22 Block and 6 Thorns.', fx: { block: 22, thorn: 6 } },
  { id: 'starfall-seeds', name: 'Starfall Seeds', cost: 2, rarity: 'rare', kind: 'Strike', icon: '🌠', text: 'Deal 9 damage to ALL. Plant 3 Bloom.', fx: { dmg: 9, aoe: true, bloom: 3 } },
  { id: 'solar-flare', name: 'Solar Flare', cost: 2, rarity: 'rare', kind: 'Rite', icon: '🔆', text: 'Gain 3 Sunpower. Draw 1 card.', fx: { power: 3, draw: 1 } },
  { id: 'perennial', name: 'Perennial', cost: 2, rarity: 'rare', kind: 'Rite', icon: '♾', text: 'Bloom is no longer lost when harvested.', fx: { perennial: true } },
  { id: 'midnight-market', name: 'Midnight Market', cost: 1, rarity: 'rare', kind: 'Harvest', icon: '🪙', text: 'Gain 8 gold per Bloom. Lose all Bloom.', fx: { harvestGold: 8 } },
  { id: 'worldroot', name: 'Worldroot', cost: 3, rarity: 'rare', kind: 'Rite', icon: '🌍', text: 'Apply 10 Wither to ALL. Gain 10 Block.', fx: { wither: 10, aoe: true, block: 10 } },
  { id: 'comet-sickle', name: 'Comet Sickle', cost: 2, rarity: 'rare', kind: 'Strike', icon: '☄', text: 'Deal 12 damage twice.', fx: { dmg: 12, hits: 2 } },
  { id: 'moonwell', name: 'Moonwell', cost: 2, rarity: 'rare', kind: 'Rite', icon: '⛲', text: 'Heal 12. Draw 2 cards.', fx: { heal: 12, draw: 2 } },
  { id: 'thorn-crown', name: 'Thorn Crown', cost: 2, rarity: 'rare', kind: 'Guard', icon: '👑', text: 'Gain 12 Thorns. Gain 6 Block.', fx: { thorn: 12, block: 6 } },
  { id: 'aurora-graft', name: 'Aurora Graft', cost: 1, rarity: 'rare', kind: 'Seed', icon: '🌌', text: 'Plant 4 Bloom. Gain 1 Energy.', fx: { bloom: 4, energy: 1 } },
  { id: 'final-furrow', name: 'The Final Furrow', cost: 4, rarity: 'rare', kind: 'Strike', icon: '⚡', text: 'Deal 34 damage.', fx: { dmg: 34 } },
  { id: 'garden-of-echoes', name: 'Garden of Echoes', cost: 2, rarity: 'rare', kind: 'Rite', icon: '🔔', text: 'Draw 4 cards. Gain 2 Energy. Exhaust.', fx: { draw: 4, energy: 2, exhaust: true } },
  { id: 'silver-rain', name: 'Silver Rain', cost: 2, rarity: 'rare', kind: 'Rite', icon: '✨', text: 'Plant 5 Bloom. Heal 6.', fx: { bloom: 5, heal: 6 } },
  { id: 'dusk-reaper', name: 'Dusk Reaper', cost: 2, rarity: 'rare', kind: 'Harvest', icon: '🦇', text: 'Deal 4 damage per Bloom, heal that much. Lose all Bloom.', fx: { harvest: 4, harvestDrain: true } },
];

const STARTER_DECK_IDS = [
  'moonseed-strike', 'moonseed-strike', 'moonseed-strike', 'moonseed-strike',
  'furrow-guard', 'furrow-guard', 'furrow-guard', 'furrow-guard',
  'dew-sip', 'thorn-prick',
];

function cardById(id) {
  return CARD_POOL.find((card) => card.id === id);
}

function rewardableCards() {
  return CARD_POOL.filter((card) => card.rarity !== 'starter');
}

function cardsOfRarity(rarity) {
  return CARD_POOL.filter((card) => card.rarity === rarity);
}
