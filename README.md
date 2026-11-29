# Lantern Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/icandoitone/makefun-best-two-player-fighting-game-20261129-1200-01/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/icandoitone/makefun-best-two-player-fighting-game-20261129-1200-01/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that plays offline in a desktop
browser. Two fighters meet on a lantern-lit market street: **Kestrel**, the
swift wind-hawk courier, against **Bram**, the heavy stone-badger blacksmith.
Best of three rounds, first to two round wins; a 60-second clock, health bars,
meter, and special moves with real reach.

## How to play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

Press Enter or click to fight. Player 1 and Player 2 share one keyboard.

| | Player 1 — Kestrel | Player 2 — Bram |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Special | H | / |

Special moves cost 50 meter: Kestrel's **Gale Slash** flies across the street;
Bram's **Quake Slam** rumbles along the ground. Meter builds when you land a
hit, take one, or block. Blocking stops jabs and heavies (a little chip damage
gets through) but not specials. P pauses, M mutes, R rematches.

## What is inside

- `game/` — the playable game as static files, no network request, no library:
  `index.html` plus ES modules under `src/` (config, seeded random, synth
  audio, input, world simulation, renderer, screenshot stager, boot).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — three real renders of the game's own code: title, mid-fight,
  and round end. The `?shot=title|fight|ko&seed=N` scenes stage them from the
  real simulation, so the same seed always gives the same frame.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

All art is drawn in code, all sound is synthesised in code with WebAudio, and
the names, characters and moves are original. Nothing here copies a commercial
game.

## License

MIT — see `LICENSE`.
