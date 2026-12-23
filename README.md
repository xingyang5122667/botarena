# BotArena

A complete, playable browser app where two autonomous bot strategies bid on
delivery orders in replayable duels. Static files only — no build step, no
network requests.

## Open the app

Open `game/index.html` in desktop Chrome (double-click it, or serve the folder
with any static file server). Everything runs from that single file.

## The discipline: sealed-bid delivery orders

- A duel has exactly **30 delivery orders**. Each needs **1–5 capacity units**
  and pays at most **8–28 points** (the price ceiling).
- Each bot starts with **24 capacity units**. Cost is **3 points per unit**.
- On every order both bots see the size, the ceiling and their own remaining
  capacity, then submit one hidden integer bid, or pass.
- A bid is valid only if it is **above cost**, **not above the ceiling**, and
  the bot has enough capacity left.
- The **lowest valid bid wins**; on equal bids a fixed seat priority decides
  (seat 0). The winner spends the capacity and earns `bid − cost`.
- Every order sequence is played **twice with the seats swapped**. The higher
  total score wins the duel; equal totals are a draw.

## Screens

1. **Arena** — pick bot A, bot B and a seed; play order by order with both
   bids, winner, capacity left and running score; play / pause / step
   forward / step back.
2. **Replay** — open any finished duel from its seed and step through every
   order, with a "Why" explanation per order. Seed and duel-log hash are
   shown large at the top.
3. **Leaderboard** — round-robin of all built-in bots (each pair, both seat
   orders, several seeds): wins, draws, losses, league points (3/1/0) and
   average score.
4. **Version** — run version X and version Y of a bot (bid-aggression
   factors) against the same three opponents on the same seeds; see the total
   difference and every order where the result changed.
5. **Developer** — the bot interface, plus JSON export/import of a full duel
   log.

## Determinism

The same seed and the same two bots always produce exactly the same duel log.
Orders come from a seeded PRNG (mulberry32 over an FNV-1a hash of the seed);
the replay screen shows the seed and a short 8-hex-digit hash of the log.

## Built-in bots

| Bot | Behaviour |
| --- | --- |
| Sprint | Bids just above cost to win volume |
| Marge | Bids ~85% of ceiling for margin; passes thin orders |
| Taktik | Adapts bid level to remaining capacity vs. orders left |
| Zufall-fix | Seeded pseudo-random bid in the valid range |

All four are deterministic.

## Bot interface / add a bot

A bot is a JavaScript object with a `desc` and an `fn(state)` that returns an
integer bid or `null` to pass:

```js
const MyBot = {
  desc: "My strategy",
  fn(state) {
    // state = { order: { n, size, ceiling }, capLeft, score,
    //           oppScore, ordersLeft, leg, seat, seed }
    const cost = 3 * state.order.size;
    if (state.capLeft < state.order.size) return null; // pass
    return Math.min(state.order.ceiling, cost + 2);
  },
};
```

To add it, register it in the `BOTS` object in `game/index.html`
(`MyBot` as a key), then pick it in the Arena. Invalid bids (non-integer,
≤ cost, > ceiling, or beyond remaining capacity) are treated as a pass.

## Repository layout / kit build

- `game/index.html` — the whole app (open directly, no build step)
- `screenshots/` — arena, replay, leaderboard, version comparison
- `dossier.json` — entry dossier (placeholder, to be completed on submit)
- `main.ts` — Node 22, standard library only; copies `game/`,
  `screenshots/` and `dossier.json` to `/output` deterministically
  (sorted traversal). Run with `node main.ts` (set `OUTPUT_DIR` to override
  the destination for local testing).

## License

MIT — see `LICENSE`.
