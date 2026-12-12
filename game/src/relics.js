// relics.js — 14 passive relics. combat.js and main.js ask hasRelic() at the
// moments each relic fires: combat start, turn start, harvest, shop, rest.
'use strict';

const RELIC_POOL = [
  { id: 'silver-trowel', name: 'Silver Trowel', icon: '🥄', text: 'Start each combat with 2 Bloom.' },
  { id: 'dew-collector', name: 'Dew Collector', icon: '💧', text: '+1 Energy on the first turn of combat.' },
  { id: 'thorn-locket', name: 'Thorn Locket', icon: '🌹', text: 'Start each combat with 3 Thorns.' },
  { id: 'moonstone', name: 'Moonstone', icon: '🌙', text: 'Draw 1 extra card each turn.' },
  { id: 'gilded-can', name: 'Gilded Watering Can', icon: '🪙', text: 'Harvests also gain 10 gold.' },
  { id: 'oak-heart', name: 'Oak Heart', icon: '🌳', text: '+12 Max HP. Heal 12 now.' },
  { id: 'firefly-crown', name: 'Firefly Crown', icon: '👑', text: 'Start each combat with 1 Sunpower.' },
  { id: 'compost-crown', name: 'Compost Crown', icon: '🍂', text: 'Heal 4 after every fight.' },
  { id: 'glass-seed', name: 'Glass Seed', icon: '🔮', text: 'The first card each combat costs 0.' },
  { id: 'merchant-scale', name: "Merchant's Scale", icon: '⚖', text: 'Shop prices are 25% lower.' },
  { id: 'night-owl', name: 'Night Owl', icon: '🦉', text: 'Rest sites also upgrade a card free.' },
  { id: 'blood-rose', name: 'Blood Rose', icon: '🥀', text: 'Killing an enemy heals 3 HP.' },
  { id: 'everbloom', name: 'Everbloom', icon: '✿', text: 'Bloom carries between combats.' },
  { id: 'eclipse-lens', name: 'Eclipse Lens', icon: '🌑', text: 'Elites and bosses take +25% damage.' },
];

function relicById(id) {
  return RELIC_POOL.find((relic) => relic.id === id);
}
