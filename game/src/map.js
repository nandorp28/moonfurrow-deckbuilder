// map.js — the branching room map. Each act is 7 rows of rooms that fork and
// rejoin, ending in a boss room. Node kinds: fight, elite, rest, shop,
// treasure (a relic), boss. The player picks one reachable room per row.
'use strict';

const NODE_KINDS = {
  fight:    { icon: '⚔', label: 'Fight',    blurb: 'A garden horror. Win a card.' },
  elite:    { icon: '💀', label: 'Elite',    blurb: 'Deadly. Win a relic.' },
  rest:     { icon: '🔥', label: 'Rest',     blurb: 'Heal or upgrade a card.' },
  shop:     { icon: '🪙', label: 'Shop',     blurb: 'Buy cards, remove one.' },
  treasure: { icon: '🎁', label: 'Treasure', blurb: 'A free relic waits.' },
  boss:     { icon: '👑', label: 'BOSS',     blurb: 'The act ends here.' },
};

function generateActMap(rng, act) {
  const rows = [];
  const rowWidths = [2, 3, 3, 2, 3, 3, 1];
  for (let r = 0; r < rowWidths.length; r++) {
    const row = [];
    for (let c = 0; c < rowWidths[r]; c++) {
      row.push({ id: 'a' + act + 'r' + r + 'c' + c, row: r, col: c, kind: pickNodeKind(rng, r), next: [] });
    }
    rows.push(row);
  }
  // Guarantee one of each useful room per act so every run can heal and shop.
  rows[2][0].kind = 'shop';
  rows[4][rows[4].length - 1].kind = 'rest';
  rows[3][0].kind = 'elite';
  rows[5][0].kind = 'treasure';
  rows[6][0].kind = 'boss';
  rows[0].forEach((node) => { node.kind = 'fight'; });
  // Wire each room to the nearest one or two rooms in the row above.
  for (let r = 0; r < rows.length - 1; r++) {
    const here = rows[r];
    const above = rows[r + 1];
    here.forEach((node, i) => {
      const spread = above.length / here.length;
      const centre = Math.min(above.length - 1, Math.floor((i + 0.5) * spread));
      node.next.push(above[centre].id);
      if (rng() < 0.55) {
        const neighbour = centre + (rng() < 0.5 ? -1 : 1);
        if (neighbour >= 0 && neighbour < above.length && !node.next.includes(above[neighbour].id)) {
          node.next.push(above[neighbour].id);
        }
      }
    });
    // Every room above must be reachable from somewhere below.
    above.forEach((target, j) => {
      if (!here.some((node) => node.next.includes(target.id))) {
        const nearest = here[Math.min(here.length - 1, Math.floor(j * here.length / above.length))];
        nearest.next.push(target.id);
      }
    });
  }
  return rows;
}

function pickNodeKind(rng, row) {
  if (row === 0) return 'fight';
  const roll = rng();
  if (roll < 0.48) return 'fight';
  if (roll < 0.60) return 'elite';
  if (roll < 0.72) return 'rest';
  if (roll < 0.84) return 'shop';
  if (roll < 0.92) return 'treasure';
  return 'fight';
}

function findNode(rows, id) {
  for (const row of rows) {
    const hit = row.find((node) => node.id === id);
    if (hit) return hit;
  }
  return null;
}

function reachableNodeIds(run) {
  if (!run.currentNodeId) return run.mapRows[0].map((node) => node.id);
  const current = findNode(run.mapRows, run.currentNodeId);
  return current ? current.next : [];
}
