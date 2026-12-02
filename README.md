# ORBWRIGHT

A one-sun arcade game. You are the keeper of a small sun in a dark ring. Husks on the rim
throw shards at it; your rim is the only thing between them. Catch a shard and it flies back
out — catch it off-centre and you bank it into another husk.

[![make.fun — best arcade game](https://img.shields.io/badge/make.fun-best%20arcade%20game-ffb547?style=flat-square)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank — pending grade](https://img.shields.io/badge/rank-pending%20grade-64f0ff?style=flat-square)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward — $100 pool](https://img.shields.io/badge/reward-%24100%20pool-ff4f78?style=flat-square)](https://make.fun/bounty/best-arcade-game-20261201-2000)

## Play

Open `game/index.html` (or serve `game/` with any static server). No build step, no network
requests, no assets: every sprite, particle and sound is generated in code.

- **Mouse** — aim the rim
- **WASD** — drift the sun inside the ring
- **← →** — turn the rim without a mouse
- **Space / click** — surge, clears nearby shards and chips husks
- **R** — restart instantly

## The one rule, and the depth under it

A shard that touches the rim is reflected. Hit it with the rim's centre and it is a **perfect**
return (double damage, white flash). Hit it with an edge and it banks up to 47°, scores a
**BANK** bonus, and can punch through a husk into the next one. Shards that pass within 42 units
of the sun without touching it pay a **graze** bonus — the riskiest points in the game. Every
deflect and graze grows the chain; every six chain links raise the multiplier, up to ×8.
Getting hit breaks the chain.

Husks telegraph every shot with a dashed aim line and a closing ring. Waves rotate one anchor
pattern (drone, fan, spiral, dart, heavy) through a growing mix, so each tide is readable and
a little faster than the last. Every third tide repairs one hull. Surge charges are earned by
holding a chain, not by spending it.

## Layout

```
main.ts                  hand-in: copies game/ + screenshots/, writes dossier.json
game/index.html          the page; loads one ES module
game/src/config.js       arena, palette, wave curve, every tuned number
game/src/rng.js          seeded mulberry32 PRNG
game/src/input.js        keyboard + pointer state
game/src/audio.js        WebAudio synth (oscillators and one noise buffer)
game/src/fx.js           particles, floating score text, screen shake decay
game/src/entities.js     husks, shards, embers, collision and reflection
game/src/scoring.js      points, chain multiplier, surge charges
game/src/waves.js        wave composition and progression
game/src/render.js       arena, entities, HUD, title and game over
game/src/demo.js         deterministic staged frames for screenshots
game/src/main.js         boot, run state, fixed-step loop
```

## Reproducible frames

Simulation runs on a fixed 1/120 s step with a seeded PRNG. For screenshots:

```
game/index.html?state=title&seed=1
game/index.html?state=play&seed=7
game/index.html?state=over&seed=9
```

`state=play` and `state=over` stage fixed frames and stop the clock; no input or wall-clock is
read. A normal run seeds itself from `crypto.getRandomValues`, never `Math.random`.

## Hand in

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/game/`, `out/screenshots/` and `out/dossier.json` with `buildDossier`.

## License

MIT — see [LICENSE](LICENSE).
