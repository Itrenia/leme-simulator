# Contributing

## Ideas and bugs
Anyone can open an issue. For a bug, say what you did, what happened, and which phone or computer and browser you use. A screenshot helps.

## Code
Only people who were given access to this repo can open pull requests. Want to help? Open an issue and ask.

1. Make a branch.
2. Change something in `game/` and try it (see the README).
3. Add a line to [CHANGELOG.md](CHANGELOG.md) under today's date.
4. Open a pull request: what changed, and how you tested it.

Keep each pull request to one thing. Once it is merged into `main`, the website updates by itself.

## Rules
- Plain JavaScript modules, no build step, no new libraries without asking first.
- It has to stay smooth on phones: at most about 350,000 triangles in one view.
- Try it on a phone-sized screen too, with touch.
- Only original work: nothing copied from other games, no real logos, emblems or school crests, invented brands.
- No real people without their permission. No addresses, phone numbers or other private details: everything here is public.
- The scouts are kids. They can't be pushed, punched, hit or knocked over.
- Keep old saves working.
- Game text: short and simple, no em dashes.

## Where things are
- `main.js`: the player, the week, the menu, the main loop
- `core.js`, `kit.js`, `plan.js`: walking and walls, building shapes, the campus plan
- `gfx*.js`: picture quality and speed
- `ui.js`, `ui.css`: buttons, sheets and settings
- `feat*.js`: weather, phone, jobs, friends, photo mode
- `dhs*.js`: Dunman High School and the scouts
- `studio*`, `fablab*`, `canteen*`, `library*`, `centre*`, `hostel*`, `sports*`, `city*`: places

Handy in the address bar: `?tier=low` (phone graphics), `?tier=high`. Handy in the browser console: `__leme.go(x, y, z, heading)`, `__leme.hour = 21`.
