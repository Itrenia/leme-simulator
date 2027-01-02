# Contributing

## Ideas and bugs
Anyone can open an issue. For a bug, say what you did, what happened, and which phone or computer and browser you use. A screenshot helps.

## Code
Only people who were given access to this repo can open pull requests. Want to help? Open an issue and ask.

1. Make a branch.
2. Change something in `game/`, run `node tools/check.mjs`, and try it (see the README).
3. Add a line to [CHANGELOG.md](CHANGELOG.md) under today's date.
   Something new to do in the game also gets a line in `game/features/guide_list.js`, so that the guide shows it.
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
See [AGENTS.md](AGENTS.md): the folders, how to add a place or feature, and the tools that check a change in seconds.

Handy in the address bar: `?tier=low` (phone graphics), `?tier=high`, `?only=studio` (just one place). Handy in the browser console: `__leme.go(x, y, z, heading)`, `__leme.hour = 21`.
