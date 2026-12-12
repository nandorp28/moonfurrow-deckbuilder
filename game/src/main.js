// main.js — game flow: title → branching map → combat / shop / rest /
// treasure → card reward → next act → boss. Also keyboard controls and the
// deterministic ?shot= states used for the entry screenshots.
'use strict';

const G = {
  screen: 'title',
  run: null,
  combat: null,
  reward: null,
  shop: null,
  restNote: '',
  titleSeed: randomSeedText(),
};

function refresh() {
  renderGame(G);
}

function rollRewardCards(run, count, elite) {
  const offers = [];
  const seen = new Set();
  while (offers.length < count) {
    const roll = run.rng();
    const rarity = elite
      ? (roll < 0.35 ? 'rare' : roll < 0.75 ? 'uncommon' : 'common')
      : (roll < 0.12 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common');
    const card = rngPick(run.rng, cardsOfRarity(rarity));
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    offers.push(makeCardInstance(card.id));
  }
  return offers;
}

function rollRelic(run) {
  const pool = unownedRelics(run);
  return pool.length ? rngPick(run.rng, pool) : null;
}

function encounterFor(run, kind) {
  if (kind === 'boss') {
    const boss = bossForAct(run.act);
    return run.act >= 3 ? [boss] : [boss, rngPick(run.rng, enemiesForAct(run.act, false))];
  }
  if (kind === 'elite') return [rngPick(run.rng, enemiesForAct(run.act, true))];
  const count = run.roomsCleared < 2 ? 1 : (run.rng() < 0.55 ? 2 : 1);
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(rngPick(run.rng, enemiesForAct(run.act, false)));
  return foes;
}

function afterRoomCleared() {
  const run = G.run;
  run.roomsCleared += 1;
  const node = findNode(run.mapRows, run.currentNodeId);
  if (node && node.kind === 'boss') {
    if (run.act >= 3) {
      G.screen = 'victory';
      SoundGarden.victory();
    } else {
      advanceToNextAct(run);
      G.screen = 'map';
    }
  } else {
    G.screen = 'map';
  }
  refresh();
}

const Game = {
  startRun() {
    SoundGarden.wake();
    const input = document.getElementById('seed-input');
    const seed = input && input.value.trim() ? input.value.trim().toUpperCase() : G.titleSeed;
    G.run = newRun(seed);
    G.screen = 'map';
    refresh();
  },

  backToTitle() {
    G.titleSeed = randomSeedText();
    G.screen = 'title';
    refresh();
  },

  chooseNode(nodeId) {
    SoundGarden.wake();
    const run = G.run;
    const node = findNode(run.mapRows, nodeId);
    if (!node || !reachableNodeIds(run).includes(nodeId)) return;
    run.currentNodeId = nodeId;
    run.visitedIds.push(nodeId);
    if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
      G.combat = startCombat(run, encounterFor(run, node.kind), node.kind);
      G.screen = 'combat';
    } else if (node.kind === 'shop') {
      const discount = hasRelic(run, 'merchant-scale') ? 0.75 : 1;
      G.shop = {
        cards: rollRewardCards(run, 3, false).map((instance) => ({
          instance,
          price: Math.round((45 + cardById(instance.id).cost * 25 +
            (cardById(instance.id).rarity === 'rare' ? 60 : 0)) * discount),
        })),
        relic: rollRelic(run),
        relicPrice: Math.round(150 * discount),
        removePrice: Math.round(75 * discount),
        note: 'The stallkeeper is a moth in a waistcoat. Fair prices, mostly.',
      };
      G.screen = 'shop';
    } else if (node.kind === 'rest') {
      G.restNote = hasRelic(run, 'night-owl')
        ? 'Night Owl: resting here also upgrades a card free.' : '';
      G.screen = 'rest';
    } else if (node.kind === 'treasure') {
      const relic = rollRelic(run);
      if (relic) gainRelic(run, relic.id);
      G.reward = { gold: 40, cards: rollRewardCards(run, 3, false), relic };
      run.gold += 40;
      G.screen = 'reward';
    }
    refresh();
  },

  clickCard(uid) {
    SoundGarden.wake();
    const combat = G.combat;
    const instance = combat.hand.find((held) => held.uid === uid);
    if (!instance) return;
    const card = cardById(instance.id);
    if (cardCost(combat, instance) > combat.energy) {
      combat.log = 'Not enough Energy for ' + card.name + ' (costs ' + card.cost + ').';
      refresh();
      return;
    }
    if (cardNeedsTarget(card)) {
      combat.selectedUid = combat.selectedUid === uid ? null : uid;
      refresh();
      return;
    }
    playCard(G.run, combat, instance, null);
    this.afterCombatAction();
  },

  clickEnemy(index) {
    const combat = G.combat;
    if (!combat || combat.selectedUid === null) return;
    const instance = combat.hand.find((held) => held.uid === combat.selectedUid);
    const enemy = combat.enemies[index];
    if (!instance || !enemy || enemy.hp <= 0) return;
    playCard(G.run, combat, instance, enemy);
    this.afterCombatAction();
  },

  endTurn() {
    SoundGarden.wake();
    endTurn(G.run, G.combat);
    if (G.run.hp > 0 && !G.combat.over) SoundGarden.hurt();
    this.afterCombatAction();
  },

  afterCombatAction() {
    const run = G.run;
    const combat = G.combat;
    if (combat.over && combat.result === 'defeat') {
      G.screen = 'defeat';
      SoundGarden.defeat();
      refresh();
      return;
    }
    if (combat.over && combat.result === 'victory') {
      const elite = combat.roomKind === 'elite' || combat.roomKind === 'boss';
      const gold = rngInt(run.rng, 18, 32) + (elite ? 35 : 0);
      run.gold += gold;
      run.stats.goldEarned += gold;
      if (hasRelic(run, 'compost-crown')) healRun(run, 4);
      let relic = null;
      if (elite) {
        relic = rollRelic(run);
        if (relic) gainRelic(run, relic.id);
      }
      G.reward = { gold, cards: rollRewardCards(run, 3, elite), relic };
      G.screen = 'reward';
      SoundGarden.coin();
    }
    refresh();
  },

  takeRewardCard(uid) {
    const offer = G.reward.cards.find((instance) => instance.uid === uid);
    if (offer) G.run.deck.push(offer);
    SoundGarden.playCard();
    afterRoomCleared();
  },

  skipReward() {
    afterRoomCleared();
  },

  buyCard(uid) {
    const run = G.run;
    const offer = G.shop.cards.find((entry) => entry.instance.uid === uid);
    if (!offer) return;
    if (run.gold < offer.price) {
      G.shop.note = 'Not enough gold — that card costs ' + offer.price + '.';
    } else {
      run.gold -= offer.price;
      run.deck.push(offer.instance);
      G.shop.cards = G.shop.cards.filter((entry) => entry !== offer);
      G.shop.note = cardById(offer.instance.id).name + ' added to your deck.';
      SoundGarden.coin();
    }
    refresh();
  },

  buyRelic() {
    const run = G.run;
    if (!G.shop.relic) return;
    if (run.gold < G.shop.relicPrice) {
      G.shop.note = 'The relic costs ' + G.shop.relicPrice + ' gold.';
    } else {
      run.gold -= G.shop.relicPrice;
      gainRelic(run, G.shop.relic.id);
      G.shop.note = G.shop.relic.name + ' is yours: ' + G.shop.relic.text;
      G.shop.relic = null;
      SoundGarden.harvest();
    }
    refresh();
  },

  removeCardService() {
    const run = G.run;
    if (run.gold < G.shop.removePrice) {
      G.shop.note = 'Card removal costs ' + G.shop.removePrice + ' gold.';
      refresh();
      return;
    }
    const basics = run.deck.filter((instance) => cardById(instance.id).rarity === 'starter');
    const victim = basics.length ? basics[0] : run.deck[0];
    run.deck = run.deck.filter((instance) => instance !== victim);
    run.gold -= G.shop.removePrice;
    G.shop.note = 'Removed ' + cardById(victim.id).name + ' from your deck (' + run.deck.length + ' cards left).';
    refresh();
  },

  leaveRoom() {
    afterRoomCleared();
  },

  restHeal() {
    healRun(G.run, Math.floor(G.run.maxHp * 0.3));
    if (hasRelic(G.run, 'night-owl')) this.upgradeRandomCard();
    SoundGarden.harvest();
    afterRoomCleared();
  },

  restUpgrade() {
    this.upgradeRandomCard();
    SoundGarden.playCard();
    afterRoomCleared();
  },

  upgradeRandomCard() {
    const plain = G.run.deck.filter((instance) => !instance.upgraded);
    if (plain.length) rngPick(G.run.rng, plain).upgraded = true;
  },
};

function handleKey(event) {
  if (event.key === 'm' || event.key === 'M') {
    SoundGarden.muted = !SoundGarden.muted;
    return;
  }
  if (G.screen === 'title' && event.key === 'Enter') Game.startRun();
  if ((G.screen === 'victory' || G.screen === 'defeat') && event.key === 'Enter') Game.backToTitle();
  if (G.screen !== 'combat') return;
  if (event.key === 'Enter' || event.key === 'e' || event.key === 'E' || event.key === ' ') {
    event.preventDefault();
    Game.endTurn();
  } else if (event.key === 'Escape') {
    G.combat.selectedUid = null;
    refresh();
  } else if (/^[1-9]$/.test(event.key)) {
    const instance = G.combat.hand[Number(event.key) - 1];
    if (instance) Game.clickCard(instance.uid);
  }
}

// Deterministic staged states for screenshots (?shot=cover|map|reward|boss).
// Each builds a real mid-run state through the same code paths as play.
function stageScreenshot(name) {
  const run = newRun('MOON-DEW-417');
  G.run = run;
  run.gold = 186;
  run.roomsCleared = 9;
  run.act = 2;
  run.mapRows = generateActMap(run.rng, 2);
  ['silver-trowel', 'moonstone', 'thorn-locket', 'gilded-can'].forEach((id) => gainRelic(run, id));
  ['eclipse-bloom', 'golden-scythe', 'moonpetal-blade', 'thorn-hedge', 'owl-omen', 'sunpower-tonic']
    .forEach((id) => run.deck.push(makeCardInstance(id)));
  run.deck[2].upgraded = true;

  if (name === 'map') {
    const path = [run.mapRows[0][0], run.mapRows[1][1], run.mapRows[2][1], run.mapRows[3][0]];
    run.visitedIds = path.map((node) => node.id);
    run.currentNodeId = path[path.length - 1].id;
    run.hp = 54;
    G.screen = 'map';
  } else if (name === 'reward') {
    run.hp = 61;
    const relic = relicById('firefly-crown');
    gainRelic(run, relic.id);
    G.reward = {
      gold: 57,
      relic,
      cards: ['reapers-moon', 'glasshouse', 'crescent-volley'].map((id) => makeCardInstance(id)),
    };
    G.screen = 'reward';
  } else if (name === 'boss') {
    run.act = 3;
    run.roomsCleared = 20;
    run.hp = 47;
    run.maxHp = 84;
    G.combat = startCombat(run, [bossForAct(3)], 'boss');
    stageHand(run, ['eclipse-bloom', 'reapers-moon', 'ancient-oak', 'moonpetal-blade', 'dew-sip']);
    G.combat.bloom = 7;
    G.combat.block = 9;
    G.combat.thorn = 6;
    G.combat.power = 2;
    G.combat.enemies[0].hp = 132;
    G.combat.enemies[0].exposed = 2;
    G.combat.enemies[0].wither = 5;
    G.combat.log = 'THE UNWATERED cracks the earth. Harvest 7 Bloom — or block 20.';
    G.screen = 'combat';
  } else {
    run.hp = 58;
    const foes = [ENEMY_POOL.find((e) => e.id === 'nettle-knight'),
      ENEMY_POOL.find((e) => e.id === 'foxglove-witch')];
    G.combat = startCombat(run, foes, 'elite');
    stageHand(run, ['moonpetal-blade', 'scatter-sow', 'golden-scythe', 'thorn-hedge', 'owl-omen']);
    G.combat.bloom = 5;
    G.combat.block = 8;
    G.combat.power = 1;
    G.combat.enemies[0].hp = 41;
    G.combat.enemies[0].exposed = 2;
    G.combat.enemies[1].hp = 33;
    G.combat.enemies[1].wither = 4;
    G.combat.enemies[1].patternIdx = 1;
    G.combat.log = 'Intent: Nettle Knight blocks 16, Foxglove Witch attacks 13. You hold 5 Bloom.';
    G.screen = 'combat';
  }
  refresh();
}

function stageHand(run, cardIds) {
  const combat = G.combat;
  combat.hand = cardIds.map((id) => makeCardInstance(id));
  combat.drawPile = run.deck.slice(0, 11);
  combat.discardPile = run.deck.slice(11, 15);
  combat.energy = 3;
  combat.maxEnergy = 3;
}

document.addEventListener('keydown', handleKey);
document.addEventListener('pointerdown', () => SoundGarden.wake());

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) stageScreenshot(shotName);
else refresh();
