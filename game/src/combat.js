// combat.js — turn-based card combat. Energy refills each turn, Block
// absorbs hits, Bloom is planted then harvested, and every enemy telegraphs
// its intent (Attack 12, Block 10, Wither 3…) before it acts. Statuses:
// Weak (deals 25% less), Exposed (takes 50% more), Wither (poison ticks),
// Thorns (reflect), Sunpower (attacks hit harder).
'use strict';

function startCombat(run, enemyDefs, roomKind) {
  const combat = {
    roomKind,
    enemies: enemyDefs.map((def) => ({
      def, name: def.name, glyph: def.glyph, hue: def.hue,
      hp: def.hp, maxHp: def.hp, block: 0, strength: 0,
      weak: 0, exposed: 0, wither: 0, patternIdx: 0,
    })),
    drawPile: rngShuffle(run.rng, run.deck.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    block: 0,
    bloom: hasRelic(run, 'silver-trowel') ? 2 : 0,
    thorn: hasRelic(run, 'thorn-locket') ? 3 : 0,
    power: hasRelic(run, 'firefly-crown') ? 1 : 0,
    perennial: false,
    turn: 1,
    energyNext: 0,
    playerWither: 0,
    firstCardFree: hasRelic(run, 'glass-seed'),
    selectedUid: null,
    log: 'The ' + enemyDefs.map((d) => d.name).join(' and ') + ' stir in the furrows…',
    floaters: [],
    over: false,
  };
  if (hasRelic(run, 'everbloom')) combat.bloom += run.carriedBloom;
  if (hasRelic(run, 'dew-collector')) combat.energy += 1;
  drawCards(run, combat, 5 + (hasRelic(run, 'moonstone') ? 1 : 0));
  return combat;
}

function currentIntent(enemy) {
  return enemy.def.pattern[enemy.patternIdx % enemy.def.pattern.length];
}

function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = rngShuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
      combat.log = 'Discard shuffled back into the draw pile.';
    }
    if (combat.hand.length < 10) combat.hand.push(combat.drawPile.pop());
  }
}

function cardCost(combat, instance) {
  if (combat.firstCardFree) return 0;
  return cardById(instance.id).cost;
}

function cardNeedsTarget(card) {
  const fx = card.fx;
  if (fx.aoe) return false;
  return Boolean(fx.dmg || fx.weak || fx.exposed || fx.wither || fx.harvest);
}

function upgradedBonus(instance, key) {
  if (!instance.upgraded) return 0;
  if (key === 'dmg' || key === 'block') return 3;
  if (key === 'bloom' || key === 'heal') return 2;
  return 0;
}

function damageEnemy(run, combat, enemy, rawAmount, ignoreExposed) {
  let amount = rawAmount;
  if (!ignoreExposed && enemy.exposed > 0) amount = Math.floor(amount * 1.5);
  if (hasRelic(run, 'eclipse-lens') && (enemy.def.elite || enemy.def.boss)) {
    amount = Math.floor(amount * 1.25);
  }
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  combat.floaters.push({ target: enemy.name, text: '-' + dealt, kind: 'damage' });
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    run.stats.kills += 1;
    if (hasRelic(run, 'blood-rose')) healRun(run, 3);
    combat.log = enemy.name + ' wilts into compost!';
  }
  return dealt;
}

function damagePlayer(run, combat, rawAmount, sourceEnemy) {
  const blocked = Math.min(combat.block, rawAmount);
  combat.block -= blocked;
  const dealt = rawAmount - blocked;
  run.hp -= dealt;
  combat.floaters.push({ target: 'player', text: '-' + dealt, kind: 'hurt' });
  if (sourceEnemy && combat.thorn > 0 && sourceEnemy.hp > 0) {
    damageEnemy(run, combat, sourceEnemy, combat.thorn, true);
    combat.log = 'Thorns bite ' + sourceEnemy.name + ' for ' + combat.thorn + '.';
  }
  return dealt;
}

function spendBloom(run, combat) {
  const bloom = combat.bloom;
  if (!combat.perennial) combat.bloom = 0;
  if (bloom > 0) run.stats.harvests += 1;
  if (hasRelic(run, 'gilded-can') && bloom > 0) {
    run.gold += 10;
    run.stats.goldEarned += 10;
  }
  return bloom;
}

function playCard(run, combat, instance, targetEnemy) {
  const card = cardById(instance.id);
  const fx = card.fx;
  const cost = cardCost(combat, instance);
  if (combat.over || cost > combat.energy) return false;
  combat.energy -= cost;
  combat.firstCardFree = false;
  combat.hand = combat.hand.filter((held) => held.uid !== instance.uid);
  run.stats.cardsPlayed += 1;
  const targets = fx.aoe ? combat.enemies.filter((e) => e.hp > 0)
    : (targetEnemy ? [targetEnemy] : []);
  let harvested = 0;
  if (fx.harvest || fx.harvestGold || fx.harvestHeal) harvested = spendBloom(run, combat);

  for (const enemy of targets) {
    if (fx.dmg) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits; h++) {
        const perBloom = fx.dmgPerBloom ? fx.dmgPerBloom * combat.bloom : 0;
        damageEnemy(run, combat, enemy, fx.dmg + upgradedBonus(instance, 'dmg') + combat.power + perBloom);
      }
    }
    if (fx.harvest) {
      const dealt = damageEnemy(run, combat, enemy, fx.harvest * harvested + combat.power);
      if (fx.harvestDrain) healRun(run, dealt);
    }
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.exposed) enemy.exposed += fx.exposed;
    if (fx.wither) enemy.wither += fx.wither;
  }
  if (fx.block) combat.block += fx.block + upgradedBonus(instance, 'block');
  if (fx.bloom) combat.bloom += fx.bloom + upgradedBonus(instance, 'bloom');
  if (fx.thorn) combat.thorn += fx.thorn;
  if (fx.power) combat.power += fx.power;
  if (fx.heal) healRun(run, fx.heal + upgradedBonus(instance, 'heal'));
  if (fx.harvestHeal) healRun(run, fx.harvestHeal * harvested);
  if (fx.harvestGold) {
    const gained = fx.harvestGold * harvested;
    run.gold += gained;
    run.stats.goldEarned += gained;
  }
  if (fx.energy) combat.energy += fx.energy;
  if (fx.energyNext) combat.energyNext += fx.energyNext;
  if (fx.perennial) combat.perennial = true;
  if (fx.selfDmg) run.hp -= fx.selfDmg;
  if (fx.draw) drawCards(run, combat, fx.draw);

  if (fx.exhaust) combat.exhaustPile.push(instance);
  else combat.discardPile.push(instance);
  combat.selectedUid = null;
  combat.log = 'Played ' + card.name + (harvested ? ' — harvested ' + harvested + ' Bloom!' : '.');
  if (fx.harvest) SoundGarden.harvest(); else if (fx.dmg) SoundGarden.hit();
  else if (fx.block) SoundGarden.block(); else SoundGarden.playCard();
  checkCombatEnd(run, combat);
  return true;
}

function resolveEnemyIntent(run, combat, enemy) {
  const intent = currentIntent(enemy);
  enemy.patternIdx += 1;
  let amount = intent.amount + enemy.strength;
  if (enemy.weak > 0 && (intent.kind === 'attack' || intent.kind === 'multi' || intent.kind === 'drain')) {
    amount = Math.floor(amount * 0.75);
  }
  if (intent.kind === 'attack') damagePlayer(run, combat, amount, enemy);
  else if (intent.kind === 'multi') {
    for (let h = 0; h < intent.hits; h++) damagePlayer(run, combat, amount, enemy);
  } else if (intent.kind === 'block') enemy.block += intent.amount;
  else if (intent.kind === 'buff') enemy.strength += intent.amount;
  else if (intent.kind === 'curse') combat.playerWither += intent.amount;
  else if (intent.kind === 'drain') {
    const dealt = damagePlayer(run, combat, amount, enemy);
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + dealt);
  }
  combat.log = enemy.name + ': ' + intentLabel(intent, enemy.strength).replace('⚔ Intent: ', '') + '.';
}

function endTurn(run, combat) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selectedUid = null;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.wither > 0) {
      damageEnemy(run, combat, enemy, enemy.wither, true);
      enemy.wither = Math.max(0, enemy.wither - 1);
      if (enemy.hp <= 0) continue;
    }
    resolveEnemyIntent(run, combat, enemy);
    if (run.hp <= 0) break;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.exposed > 0) enemy.exposed -= 1;
  }
  if (checkCombatEnd(run, combat)) return;
  if (combat.playerWither > 0) {
    run.hp -= combat.playerWither;
    combat.log = 'Wither saps you for ' + combat.playerWither + '.';
    combat.playerWither = Math.max(0, combat.playerWither - 1);
    if (checkCombatEnd(run, combat)) return;
  }
  combat.turn += 1;
  combat.block = 0;
  combat.energy = combat.maxEnergy + combat.energyNext;
  combat.energyNext = 0;
  drawCards(run, combat, 5 + (hasRelic(run, 'moonstone') ? 1 : 0));
  combat.log = 'Turn ' + combat.turn + ' — the moon climbs. Plan around their intents.';
}

function checkCombatEnd(run, combat) {
  if (run.hp <= 0) {
    combat.over = true;
    combat.result = 'defeat';
    return true;
  }
  if (combat.enemies.every((enemy) => enemy.hp <= 0)) {
    combat.over = true;
    combat.result = 'victory';
    run.carriedBloom = combat.bloom;
    return true;
  }
  return false;
}
