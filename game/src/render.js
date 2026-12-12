// render.js — every screen as DOM: title, branching map, combat (hand,
// energy, draw/discard piles, telegraphed intents), card reward, shop,
// rest, victory and defeat. Cards are real DOM so their cost, name and
// rules text stay legible at a glance.
'use strict';

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function hpBar(hp, maxHp, cls) {
  const pct = Math.max(0, Math.min(100, Math.round(100 * hp / maxHp)));
  return '<div class="hpbar ' + (cls || '') + '"><div class="hpfill" style="width:' + pct + '%"></div>' +
    '<span>♥ ' + Math.max(0, hp) + ' / ' + maxHp + '</span></div>';
}

function relicRow(run) {
  if (!run.relics.length) return '<span class="relic-none">no relics yet</span>';
  return run.relics.map((id) => {
    const relic = relicById(id);
    return '<span class="relic-chip" title="' + esc(relic.name + ': ' + relic.text) + '">' +
      relic.icon + ' ' + esc(relic.name) + '</span>';
  }).join('');
}

function topBar(run) {
  return '<header id="topbar">' +
    '<div class="brand">☾ MOONFURROW</div>' +
    '<div class="stat">♥ HP <b>' + Math.max(0, run.hp) + '/' + run.maxHp + '</b></div>' +
    '<div class="stat">🪙 Gold <b>' + run.gold + '</b></div>' +
    '<div class="stat">🂠 Deck <b>' + run.deck.length + ' cards</b></div>' +
    '<div class="stat">Act <b>' + run.act + ' / 3</b> · Room <b>' + (run.roomsCleared + 1) + '</b></div>' +
    '<div class="stat seed">Seed <b>' + esc(run.seed) + '</b></div>' +
    '<div class="relics">' + relicRow(run) + '</div>' +
    '</header>';
}

function cardHTML(instance, opts) {
  const card = cardById(instance.id);
  const options = opts || {};
  const cost = options.cost !== undefined ? options.cost : card.cost;
  const classes = ['card', 'rarity-' + card.rarity, 'kind-' + card.kind.toLowerCase()];
  if (options.selected) classes.push('selected');
  if (options.unplayable) classes.push('unplayable');
  if (options.big) classes.push('card-big');
  const price = options.price !== undefined
    ? '<div class="card-price">🪙 ' + options.price + ' gold</div>' : '';
  return '<button type="button" class="' + classes.join(' ') + '" data-uid="' + instance.uid + '"' +
    (options.onclick ? ' onclick="' + options.onclick + '"' : '') + '>' +
    '<span class="card-cost" title="Energy cost">' + cost + '</span>' +
    '<span class="card-name">' + esc(card.name) + (instance.upgraded ? '+' : '') + '</span>' +
    '<span class="card-art">' + card.icon + '</span>' +
    '<span class="card-kind">' + card.kind + ' · ' + card.rarity + '</span>' +
    '<span class="card-text">' + esc(card.text) + '</span>' + price + '</button>';
}

function statusChips(enemy) {
  const chips = [];
  if (enemy.block > 0) chips.push('⛨ Block ' + enemy.block);
  if (enemy.strength > 0) chips.push('☀ Strength +' + enemy.strength);
  if (enemy.weak > 0) chips.push('🌀 Weak ' + enemy.weak);
  if (enemy.exposed > 0) chips.push('🎯 Exposed ' + enemy.exposed);
  if (enemy.wither > 0) chips.push('☠ Wither ' + enemy.wither);
  return chips.map((chip) => '<span class="status-chip">' + chip + '</span>').join('');
}

function enemyHTML(enemy, index, selectable) {
  const intent = currentIntent(enemy);
  const dead = enemy.hp <= 0;
  return '<div class="enemy' + (enemy.def.boss ? ' enemy-boss' : '') + (dead ? ' enemy-dead' : '') +
    (selectable && !dead ? ' enemy-targetable' : '') + '" data-enemy="' + index + '"' +
    ' onclick="Game.clickEnemy(' + index + ')" style="--hue:' + enemy.hue + '">' +
    '<div class="intent intent-' + intent.kind + '">' + esc(intentLabel(intent, enemy.strength)) + '</div>' +
    '<div class="enemy-figure"><span class="enemy-glyph">' + enemy.glyph + '</span>' +
    '<span class="enemy-shadow"></span></div>' +
    '<div class="enemy-name">' + esc(enemy.name) + (enemy.def.elite ? ' ★ ELITE' : '') +
    (enemy.def.boss ? ' ★ BOSS' : '') + '</div>' +
    hpBar(enemy.hp, enemy.maxHp, 'enemy-hp') +
    '<div class="status-row">' + statusChips(enemy) + '</div></div>';
}

function playerPanel(run, combat) {
  const chips = [];
  if (combat.block > 0) chips.push('⛨ Block ' + combat.block);
  if (combat.thorn > 0) chips.push('🌹 Thorns ' + combat.thorn);
  if (combat.power > 0) chips.push('☀ Sunpower +' + combat.power);
  if (combat.playerWither > 0) chips.push('☠ Wither ' + combat.playerWither);
  if (combat.perennial) chips.push('♾ Perennial');
  return '<div class="player-panel">' +
    '<div class="player-figure"><span class="player-glyph">🧑‍🌾</span><span class="player-lantern">🏮</span></div>' +
    '<div class="player-name">You, the Night Gardener</div>' +
    hpBar(run.hp, run.maxHp, 'player-hp') +
    '<div class="bloom-meter">✿ BLOOM <b>' + combat.bloom + '</b><small>plant it, then harvest it</small></div>' +
    '<div class="status-row">' + chips.map((c) => '<span class="status-chip">' + c + '</span>').join('') + '</div>' +
    '</div>';
}

function renderCombat(G) {
  const run = G.run;
  const combat = G.combat;
  const selected = combat.hand.find((held) => held.uid === combat.selectedUid);
  const targeting = Boolean(selected && cardNeedsTarget(cardById(selected.id)));
  const hand = combat.hand.map((instance, i) => {
    const cost = cardCost(combat, instance);
    return '<div class="hand-slot"><span class="hand-key">' + (i + 1) + '</span>' +
      cardHTML(instance, {
        cost,
        selected: instance.uid === combat.selectedUid,
        unplayable: cost > combat.energy,
        onclick: 'Game.clickCard(' + instance.uid + ')',
      }) + '</div>';
  }).join('');
  const floaters = combat.floaters.slice(-4).map((f) =>
    '<div class="floater floater-' + f.kind + '">' + esc(f.target) + ' ' + esc(f.text) + '</div>').join('');
  return topBar(run) +
    '<main id="arena">' + playerPanel(run, combat) +
    '<section id="enemies">' + combat.enemies.map((enemy, i) => enemyHTML(enemy, i, targeting)).join('') + '</section>' +
    '<div id="floaters">' + floaters + '</div></main>' +
    '<div id="combat-log">' + esc(targeting
      ? 'Choose a target for ' + cardById(selected.id).name + ' — click an enemy (Esc to cancel).'
      : combat.log) + '</div>' +
    '<footer id="handbar">' +
    '<div class="pile draw-pile"><span class="pile-icon">🂠</span><b>DRAW PILE</b><strong>' +
      combat.drawPile.length + '</strong><small>cards</small></div>' +
    '<div class="energy-orb"><small>ENERGY</small><strong>' + combat.energy + '/' + combat.maxEnergy + '</strong>' +
      '<span>' + '●'.repeat(Math.min(combat.energy, 6)) + '○'.repeat(Math.max(0, combat.maxEnergy - combat.energy)) + '</span></div>' +
    '<div id="hand">' + hand + '</div>' +
    '<div class="turn-box"><button type="button" id="end-turn" onclick="Game.endTurn()">END TURN ⏎</button>' +
    '<div class="pile discard-pile"><span class="pile-icon">🗑</span><b>DISCARD</b><strong>' +
      combat.discardPile.length + '</strong><small>cards</small></div></div>' +
    '</footer>';
}

function nodePosition(rows, node) {
  const row = rows[node.row];
  const x = row.length === 1 ? 50 : 12 + (76 * node.col) / (row.length - 1);
  const y = 93 - node.row * 14.3;
  return { x, y };
}

function renderMap(G) {
  const run = G.run;
  const rows = run.mapRows;
  const reachable = reachableNodeIds(run);
  let lines = '';
  for (const row of rows) for (const node of row) {
    const from = nodePosition(rows, node);
    for (const nextId of node.next) {
      const to = nodePosition(rows, findNode(rows, nextId));
      const taken = run.visitedIds.includes(node.id) && run.visitedIds.includes(nextId);
      lines += '<line x1="' + from.x + '" y1="' + from.y + '" x2="' + to.x + '" y2="' + to.y +
        '" class="' + (taken ? 'path-taken' : 'path-ahead') + '"/>';
    }
  }
  let nodes = '';
  for (const row of rows) for (const node of row) {
    const pos = nodePosition(rows, node);
    const kind = NODE_KINDS[node.kind];
    const state = node.id === run.currentNodeId ? 'node-current'
      : run.visitedIds.includes(node.id) ? 'node-visited'
      : reachable.includes(node.id) ? 'node-reachable' : 'node-locked';
    nodes += '<button type="button" class="map-node kind-' + node.kind + ' ' + state + '"' +
      ' style="left:' + pos.x + '%;top:' + pos.y + '%"' +
      (reachable.includes(node.id) ? ' onclick="Game.chooseNode(\'' + node.id + '\')"' : ' disabled') + '>' +
      '<span class="node-icon">' + kind.icon + '</span><span class="node-label">' + kind.label + '</span>' +
      (state === 'node-current' ? '<span class="node-you">YOU</span>' : '') +
      (state === 'node-visited' ? '<span class="node-check">✓</span>' : '') + '</button>';
  }
  const legend = Object.keys(NODE_KINDS).map((key) =>
    '<span class="legend-item">' + NODE_KINDS[key].icon + ' <b>' + NODE_KINDS[key].label + '</b> ' +
    NODE_KINDS[key].blurb + '</span>').join('');
  return topBar(run) +
    '<main id="map-screen"><h1>Act ' + run.act + ' — ' +
    ['the Seedbed Rows', 'the Glasshouse Deep', 'the Drought Crown'][run.act - 1] + '</h1>' +
    '<p class="map-hint">Choose your next room — every road ends at the ' +
    (run.act < 3 ? 'act boss' : 'final boss, THE UNWATERED') + '. Permadeath: fall and the run ends.</p>' +
    '<div id="map-board"><svg id="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">' + lines + '</svg>' +
    nodes + '</div><div id="map-legend">' + legend + '</div></main>';
}

function renderReward(G) {
  const reward = G.reward;
  const cards = reward.cards.map((instance) =>
    cardHTML(instance, { big: true, onclick: 'Game.takeRewardCard(' + instance.uid + ')' })).join('');
  return topBar(G.run) + '<main class="panel-screen"><div class="panel">' +
    '<h1>🌾 Victory! +' + reward.gold + ' gold</h1>' +
    (reward.relic ? '<div class="relic-banner">Relic gained: ' + reward.relic.icon + ' <b>' +
      esc(reward.relic.name) + '</b> — ' + esc(reward.relic.text) + '</div>' : '') +
    '<p>Choose <b>1 of 3 cards</b> to add to your deck (' + G.run.deck.length + ' cards), or skip:</p>' +
    '<div class="choice-row">' + cards + '</div>' +
    '<button type="button" class="wide-button" onclick="Game.skipReward()">Skip — keep the deck lean</button>' +
    '</div></main>';
}

function renderShop(G) {
  const shop = G.shop;
  const cards = shop.cards.map((offer) =>
    cardHTML(offer.instance, {
      big: true, price: offer.price,
      unplayable: G.run.gold < offer.price,
      onclick: 'Game.buyCard(' + offer.instance.uid + ')',
    })).join('');
  return topBar(G.run) + '<main class="panel-screen"><div class="panel">' +
    '<h1>🪙 The Midnight Stall</h1><p>Gold: <b>' + G.run.gold + '</b> · Deck: <b>' +
    G.run.deck.length + ' cards</b>. Click a card to buy it.</p>' +
    '<div class="choice-row">' + cards + '</div>' +
    '<div class="shop-actions">' +
    '<button type="button" class="wide-button" onclick="Game.buyRelic()">' +
    (shop.relic ? 'Buy relic ' + shop.relic.icon + ' ' + esc(shop.relic.name) + ' — ' + shop.relicPrice + ' gold' : 'Relic sold') +
    '</button>' +
    '<button type="button" class="wide-button" onclick="Game.removeCardService()">Remove a card — ' +
    shop.removePrice + ' gold</button>' +
    '<button type="button" class="wide-button primary" onclick="Game.leaveRoom()">Leave shop →</button>' +
    '</div><p class="panel-note">' + esc(shop.note || '') + '</p></div></main>';
}

function renderRest(G) {
  return topBar(G.run) + '<main class="panel-screen"><div class="panel">' +
    '<h1>🔥 A Quiet Furrow</h1><p>The moon is kind here. HP <b>' + G.run.hp + '/' + G.run.maxHp +
    '</b> · Deck <b>' + G.run.deck.length + ' cards</b>.</p>' +
    '<div class="choice-row">' +
    '<button type="button" class="rest-choice" onclick="Game.restHeal()"><span>🌙</span><b>Rest</b>' +
    '<small>Heal 30% of max HP (' + Math.floor(G.run.maxHp * 0.3) + ' HP)</small></button>' +
    '<button type="button" class="rest-choice" onclick="Game.restUpgrade()"><span>✿</span><b>Tend</b>' +
    '<small>Upgrade a random card (+3 damage / Block, +2 Bloom / heal)</small></button>' +
    '</div><p class="panel-note">' + esc(G.restNote || '') + '</p></div></main>';
}

function renderTitle(G) {
  return '<main id="title-screen">' +
    '<div class="title-moon">☾</div><h1 class="game-title">MOONFURROW</h1>' +
    '<p class="title-sub">A roguelike deckbuilder in a garden that only grows at night.<br>' +
    'Plant <b>Bloom</b>, read enemy <b>intents</b>, harvest before the drought takes you.</p>' +
    '<div class="spec-strip">54 cards · 16 enemies · 14 relics · 3 acts · branching map · seeded runs</div>' +
    '<div class="title-actions">' +
    '<button type="button" class="wide-button primary big" onclick="Game.startRun()">▶ New Run</button>' +
    '<label class="seed-label">Seed <input id="seed-input" value="' + esc(G.titleSeed) + '" maxlength="24"></label>' +
    '</div>' +
    '<div class="howto"><span>🖱 Click a card, then an enemy</span><span>⌨ 1–9 play cards</span>' +
    '<span>⏎ End turn</span><span>⚡ Energy refills each turn</span><span>💀 Permadeath</span></div>' +
    '</main>';
}

function renderEnd(G) {
  const run = G.run;
  const won = G.screen === 'victory';
  return '<main id="title-screen"><div class="title-moon">' + (won ? '🌕' : '🌑') + '</div>' +
    '<h1 class="game-title">' + (won ? 'THE GARDEN BLOOMS' : 'THE FURROW CLAIMS YOU') + '</h1>' +
    '<p class="title-sub">' + (won
      ? 'THE UNWATERED cracks open. Rain, at last, on every row.'
      : 'Permadeath. The moon keeps your seeds for the next gardener.') + '</p>' +
    '<div class="run-stats">' +
    '<span>Seed <b>' + esc(run.seed) + '</b></span><span>Rooms cleared <b>' + run.roomsCleared + '</b></span>' +
    '<span>Enemies composted <b>' + run.stats.kills + '</b></span>' +
    '<span>Cards played <b>' + run.stats.cardsPlayed + '</b></span>' +
    '<span>Harvests <b>' + run.stats.harvests + '</b></span>' +
    '<span>Damage dealt <b>' + run.stats.damageDealt + '</b></span>' +
    '<span>Final deck <b>' + run.deck.length + ' cards</b></span>' +
    '<span>Relics <b>' + run.relics.length + ' / 14</b></span></div>' +
    '<button type="button" class="wide-button primary big" onclick="Game.backToTitle()">▶ New Run</button></main>';
}

function renderGame(G) {
  const app = document.getElementById('app');
  if (G.screen === 'title') app.innerHTML = renderTitle(G);
  else if (G.screen === 'map') app.innerHTML = renderMap(G);
  else if (G.screen === 'combat') app.innerHTML = renderCombat(G);
  else if (G.screen === 'reward') app.innerHTML = renderReward(G);
  else if (G.screen === 'shop') app.innerHTML = renderShop(G);
  else if (G.screen === 'rest') app.innerHTML = renderRest(G);
  else app.innerHTML = renderEnd(G);
}
