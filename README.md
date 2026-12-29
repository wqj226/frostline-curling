# Frostline Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/wqj226/frostline-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/wqj226/frostline-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Entered in the make.fun bounty [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).

A complete, original curling game that plays offline in a desktop browser
from static files — no build step, no network requests, no libraries.
You skip the **red** stones against a yellow AI skip over a full match:
8 ends, 4 stones each per end, and the hammer (last stone) changing
hands whenever a team scores. Tied after 8? Extra end, winner takes it.

## Play

Serve the folder and open the game, or just open `game/index.html`:

```sh
node serve.ts          # then open http://localhost:8080
```

## How to play

- **Aim** with the mouse (←/→ for fine aim). The dotted line previews
  the stone's path and where it would stop on empty ice.
- **Hold** the mouse button (or SPACE) to charge the weight, **release**
  to deliver. The meter is marked in curling weights: guard, draw,
  takeout, peel.
- **Q / E** turn the handle (−2…+2). A rotating stone curls sideways,
  and the bend bites harder as the stone slows — curl around guards.
- **Sweep** while your stone slides: hold **S** / SHIFT or shake the
  mouse. Brushing melts a film of water on the pebbled ice, so the
  stone runs farther and straighter; the polished brush trail shows
  where the brooms have worked.
- Stones that stop before the hog line without touching another stone
  are hogged and removed; stones crossing a sideline or the back line
  are out of play.
- After all 8 stones, the team with the stone closest to the button
  scores one point for each of its stones nearer than the best
  opposing stone. The scoring team gives up the hammer; a blank end
  keeps it.
- **T** on the title screen picks the AI difficulty (Club / League /
  Championship), **H** help, **P** pause, **M** mute, **R** restart.

The yellow skip reads the house and calls draws, guards, freezes and
takeouts, aims off for its own curl, and sweeps its dying stones.

## Sound

Everything is synthesised with WebAudio — stone rumble on pebbled ice,
granite clacks, brush swishes, scoring chimes. No audio files.

## Layout

- `game/index.html` — the page (canvas + status line)
- `game/src/main.js` — match flow, ends, hammer, turns, input
- `game/src/physics.js` — friction, curl, sweeping, collisions, preview
- `game/src/ai.js` — the yellow skip's shot selection and delivery
- `game/src/render.js` — top-down sheet, house, stones, brush trail, HUD
- `game/src/audio.js` — WebAudio synthesis
- `game/src/scenes.js` — `?shot=cover|aim|score|title` frozen scenes
  used for the screenshots, rendered by the game's own code
- `main.ts` / `vendor/makefun-game.ts` — make.fun entry packaging:
  copies `game/` and `screenshots/` to the output and writes the dossier

## License

MIT — see `LICENSE`.
