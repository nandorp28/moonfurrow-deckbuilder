# MOONFURROW — 54 cards · 16 enemies · 14 relics · 3 acts · seeded runs

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nandorp28/moonfurrow-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/nandorp28/moonfurrow-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in a garden that only grows at night. You are the
Night Gardener: plant **Bloom** with Seed cards, read each enemy's
telegraphed **intent** (Attack 13, Block 16, Wither 3…), then **harvest**
your Bloom for damage, healing and gold before the drought takes you.

## How to play

- **Branching map, 3 acts.** Each act is 7 rows of rooms — Fight, Elite,
  Rest, Shop, Treasure — forking and rejoining up to a boss. Act 3 ends at
  **THE UNWATERED**. Permadeath: fall and the run ends.
- **Combat.** Draw 5 cards a turn, spend **Energy** (3/turn), gain Block,
  apply Weak / Exposed / Wither, grow Thorns and Sunpower. Enemies show
  their next intent with numbers — plan around it, then End Turn.
- **Deckbuilding.** After every fight choose **1 of 3 cards** (or skip).
  Elites and bosses drop **relics** (14 passive items). Shops sell cards
  and relics and remove cards; rest sites heal 30% or upgrade a card.
- **Seeded runs.** The seed is shown on screen and drives every shuffle,
  map and reward — type a seed on the title screen to replay a run.

## Controls

- Mouse: click a card, then click an enemy to target it. Click map rooms,
  reward cards and shop offers.
- Keyboard: `1`–`9` play/select cards, `Enter` / `E` / `Space` end turn,
  `Esc` cancel targeting, `M` mute.

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or:

```sh
node serve.ts   # then open http://localhost:8080
```

`main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` with the vendored library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html` + `game/style.css` — page and moonlit-garden styling
- `game/src/cards.js` — the 54-card pool (Seed / Strike / Guard / Rite / Harvest)
- `game/src/enemies.js` — 16 enemies with intent patterns
- `game/src/relics.js` — 14 passive relics
- `game/src/map.js` — branching room-map generation
- `game/src/combat.js` — energy, Block, Bloom, statuses, enemy turns
- `game/src/render.js` — every screen as DOM (legible cards and intents)
- `game/src/main.js` — run flow, shop/rest/reward, keyboard, screenshot states
- `game/src/rng.js`, `game/src/state.js`, `game/src/audio.js` — seeded RNG,
  run state, synthesized WebAudio chimes

MIT licensed. Original world, names and art; no external assets.
