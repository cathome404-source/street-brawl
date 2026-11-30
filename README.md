# ALLEY KINGS

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cathome404-source/street-brawl/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cathome404-source/street-brawl/reward.svg)](https://make.fun)

A two-player fighting game set in a rainy night-city alley. Two fighters,
one keyboard, best-of-3 rounds, super meters, and a living street that
reacts to every heavy hit. All art is drawn in code on canvas, all sound is
synthesized with WebAudio — no image or audio assets, no network requests.

## How to play

Open `game/index.html` in a browser (or run `node serve.ts` and visit
http://localhost:8080), press **Enter** on the title screen, and fight.

| | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | K |
| Kick | G | L |
| Super | H | ; |
| Taunt | T | P |

First to win 2 rounds takes the match. Blocking chips damage only; a
well-timed block is a parry and opens a punish window. Taunting fills your
super meter fast — but leaves you wide open.

## Run locally

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

## Build the dossier

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```
