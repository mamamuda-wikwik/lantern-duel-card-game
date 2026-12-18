# Lantern Duel — Cards of the Night Market

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![make.fun rank](https://make.fun/badge/best-card-game-20261218-0000/mamamuda-wikwik/lantern-duel-card-game/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![make.fun reward](https://make.fun/badge/best-card-game-20261218-0000/mamamuda-wikwik/lantern-duel-card-game/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A turn-based card duel against **The Lantern Keeper** on a glowing
night-market table: string lights, swaying lanterns, teal felt, and a
deck built from four original suits told apart by colour **and** shape —
**Moon** (gold crescent), **Wave** (teal wave), **Ember** (coral flame)
and **Leaf** (green leaf). No image or audio files, no network requests:
every glyph is inline SVG and every sound is a tiny WebAudio synth.

## How to play

Reduce the Keeper's life to 0 before he dims yours.

- Each turn your **energy** refills and grows by 1 every round (3 → 7),
  and you draw a card. Play as many cards as you can afford.
- Card kinds: **Strike** (damage), **Guard** (shield that absorbs damage
  and halves each turn), **Mend** (heal), **Draw**, **Surge** (gain
  energy) and **Drain** (damage + heal).
- **Suit combos:** the second and later cards of the same suit played in
  one turn each gain a **+3 bonus** (draws gain an extra card). The combo
  tracker under your life bar lights up as suits chain.
- Big hits shake the table; damage, healing and shield numbers float off
  the duelists; the battle log narrates every play.
- Three difficulties change the Keeper's life and how carefully his AI
  plays: **Calm** (♥34, whimsical), **Bold** (♥42, greedy, combo-hunting)
  and **Fierce** (♥50, values lethal, shields and heals with foresight).

## Controls

| Input | Action |
| --- | --- |
| Click a glowing card | Play it |
| Keys `1`–`6` | Play the card in that hand slot |
| `Space` / `Enter` | End turn (also starts from the title) |
| `R` | Restart the duel |
| 🔊 / ↻ buttons | Mute sound / restart |

## Run it

```sh
node serve.ts          # then open http://localhost:8080
node main.ts           # hand in: copies game/ + screenshots/, writes dossier.json
MAKEFUN_OUTPUT_DIR=out node main.ts   # same, to a local folder
```

Node 22+ runs the TypeScript entry directly; the game itself is plain
static files (`game/index.html` + ES modules) and plays fully offline.
Deterministic screenshot states: `?shot=start|play|win|loss&seed=1`.
The hand limit is 7 cards; when a deck runs out, its discard pile is
reshuffled back in, so a duel can never stall for lack of cards.

## Architecture

- `game/src/cards.js` — the four suits, inline SVG glyphs, card catalogue, deck builder
- `game/src/ai.js` — the Keeper's scoring brain and the three difficulties
- `game/src/main.js` — duel state, turn flow, combo rules, input, screenshot states
- `game/src/render.js` — the whole table as HTML: portraits, life bars, hands, log, overlays
- `game/src/style.css` — night-market art direction, card design, animations
- `game/src/audio.js` — WebAudio synth blips (no audio files), mutable
- `game/src/rng.js` — seeded mulberry32 RNG, so shuffles are reproducible
- `main.ts` / `serve.ts` — make.fun hand-in program and local static server
- `vendor/makefun-game.ts` — vendored make.fun dossier library (unchanged)
