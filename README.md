# Lantern Tide

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fukuda-builds/lantern-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fukuda-builds/lantern-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card game for make.fun's "Make the best card game" bounty.
You are the lighthouse keeper; the Fog Beast is coming for the light.

## How to play

Open `game/index.html` in a desktop browser. No server, no network, no build step.

- Both fighters start at **30 life**. First to 0 loses.
- Each turn you get **3 lantern oil** (energy) and draw a card.
- Four suits, told apart by colour and shape:
  - 🔥 **Flame** (orange ▲) — attack cards
  - 🛡️ **Ward** (teal ⬟) — shield cards
  - 🌊 **Tide** (blue ≈) — draw cards
  - 🌙 **Moon** (violet ☾) — healing cards
- **Resonance:** play 3 cards in one turn and the lamp bell rings —
  3 bonus damage and heal 2. Cheap cards and draw cards set it up.
- The Fog Beast's **intent** is shown every turn: read it and counter —
  shield before a heavy attack, race it when it heals.
- Controls: click a card, or keys **1–7** to play, **Space** to end turn, **R** to restart.

## Layout

```
main.ts                  hand-in program: copies game/ + screenshots/ to the
                         output dir and writes dossier.json (Node 22+)
vendor/makefun-game.ts   the make.fun kit library, copied unchanged
game/index.html          the page; opens and plays offline
game/src/cards.js        card pool, suits, deck recipe
game/src/state.js        rules: turns, oil, shield, resonance, win/loss
game/src/ai.js           the Fog Beast's choices and shown intent
game/src/render.js       table, hands, life bars, log, floaters
game/src/audio.js        WebAudio chimes generated in code
game/src/main.js         wiring: input, turns, screens, screenshot poses
game/src/style.css       night sea, lighthouse beam, big readable cards
screenshots/             4 real renders: title, battle, victory, defeat
```

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the vendored library. `vendor/makefun-game.ts` is copied unchanged from
the official make.fun kit for this bounty
(https://make.fun/c/best-card-game-20261218-0000/kit).

MIT licensed. All names, cards, art (CSS/emoji) and sounds are original;
no commercial game's content is used.
