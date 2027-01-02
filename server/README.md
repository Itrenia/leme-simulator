# The server for playing together
One Cloudflare Worker and one Durable Object per code. It passes on who is where and is the referee at the boxing ring. Nothing is stored: no accounts, no database. When it is down the game goes on alone.

- `src/index.js`: joining, positions, ready phrases, coming back after a lost line
- `src/boxing.js`: pairs, rounds, who hits whom
- `../game/together/`: what game and server share: message checks (`words.js`) and the rules (`boxing.js`)

```
cd server && npm install
npx cf dev                      # on this computer, port 5195. In the game: ?server=localhost:5195
node test.mjs                   # three players, a whole championship, about 45 s
npx cf deploy                   # live. Then: node test.mjs wss://<address>
```
A change to `game/together/` needs a deploy of the server too, and the server first. Old pages stay open for a while: keep old messages working.
