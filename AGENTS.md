# Working on this game
For anyone who changes the code, people and AI agents alike. Rules for content are in CONTRIBUTING.md.

## The loop
```
node tools/outline.mjs --find "chicken rice"   # where is it, and in which function
node tools/outline.mjs studio_hands            # what is where in a big file; then read only those lines
node tools/check.mjs                           # is my change all right? 1 to 10 s, no browser. Or: check.mjs studio
node tools/browser.mjs --only studio           # the real game, one place, one picture, about 2 s
```
First time: `cd tools && npm install`. Nothing in `tools/` is part of the game.

Before a pull request: `node tools/check.mjs --all` (GitHub runs the same), and look at it in the browser, also with `--phone --size 844x390 --tier low`. Node cannot see pictures, styles or shaders.

A refactor must change nothing: `node tools/compare.mjs origin/main` builds and plays the old and the new version and shows every difference (under a minute). After a change that uses `Math.random` in a different order, all the play lines differ; then only look for new errors.

## Where things are
| | |
|---|---|
| `game/main.js` | only the list of what is in `play/`, in order |
| `game/play/` | the player, camera, tasks, menu, map, sound, main loop. Each file says at its top what it does. Shared values are `M` and functions of later files are `hub`, both in `play/state.js` |
| `game/engine/` | `core.js` (ctx: walls, floors, people, spots), `kit.js` (shapes and materials), `hands.js` (things one can pick up), `ui.js`, `plan.js` (the campus plan) |
| `game/render/` | picture quality and speed |
| `game/body/` | people, poses, dances, falling |
| `game/places/<name>/` | places on campus. `dress/` is the small things outdoors |
| `game/far/` | places one travels to: `dhs/`, `ubi/` |
| `game/features/` | phone, weather, jobs, friends, photo mode, stickers |
| `game/together/`, `server/` | playing together: rules and messages that game and server share, and the Cloudflare server. Read `server/README.md` |
| `docs/NAMES.md` | every name on `ctx`, `api`, `G` and `env`, where it is made. Look here before making a new one |

## Adding something
- **A place, a feature, a part outdoors:** one new file that says what it is, then `node tools/index.mjs`:
  `export const part = { kind: 'feature', order: 140 };` (kinds: `place`, `feature`, `dress`; a place also has a `title` and a `weight` for the loading bar). Its default export gets `(ctx, { T, PLAN })`, `(G)` or `(D)`. No other file needs a change. `game/index.js` and the preloads in `index.html` are written by the tool.
- **A sticker:** `export const stickers = [{ ... }]` in the feature it belongs to. The shape is in `features/feat_stickers.js`.
- **A dance:** one entry in `body/dances.js`. **A pose:** `step()` in `body/people_old.js`.
- **A new shared name on ctx or G:** just set it, then run `node tools/names.mjs`.

## Traps
- A room that is built while one already walks must let frames through: `await ctx.breath?.()` between its parts. Its `ctx.update` functions start once it is complete.
- `material.clone()` loses shader changes. Use `twin()` from `engine/kit.js`.
- `api.S.day` is the day of the week, 0 to 4. For "once a day" keep `week * 10 + day`, or it blocks the same day next week.
- Keys that are held need a `blur` listener that lets go of them.
- The order of the features matters: later ones use what earlier ones put on `G`.
- `window.__leme` is for tests and the console, not for the game.
- Old saves must keep working: never rename a key in `S` or a flag.
