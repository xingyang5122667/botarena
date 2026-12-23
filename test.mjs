import { readFileSync } from "node:fs";
import assert from "node:assert";
const html = readFileSync(new URL("./game/index.html", import.meta.url), "utf8");
assert.ok(!/https?:\/\//.test(html), "no network URLs");
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const m = { exports: {} };
new Function("module", "exports", core)(m, m.exports);
const { genOrders, BOTS, validBid, runDuel, leaderboard, compareVersions } = m.exports;

const orders = genOrders("arena-1");
assert.equal(orders.length, 30);
for (const o of orders) {
  assert.ok(o.size >= 1 && o.size <= 5, "size 1-5");
  assert.ok(o.ceiling >= 8 && o.ceiling <= 28, "ceiling 8-28");
}
assert.deepEqual(genOrders("arena-1"), orders, "orders deterministic");
assert.notDeepEqual(genOrders("arena-2"), orders, "seed matters");

assert.equal(Object.keys(BOTS).length, 4);
assert.ok(validBid(10, { size: 3, ceiling: 20 }, 24));
assert.ok(!validBid(9, { size: 3, ceiling: 20 }, 24), "bid must exceed cost");
assert.ok(!validBid(21, { size: 3, ceiling: 20 }, 24), "bid <= ceiling");
assert.ok(!validBid(10, { size: 3, ceiling: 20 }, 2), "capacity");
assert.ok(!validBid(10.5, { size: 3, ceiling: 20 }, 24), "integer");

const d1 = runDuel("Sprint", "Taktik", "arena-1");
const d2 = runDuel("Sprint", "Taktik", "arena-1");
assert.deepEqual(d1, d2, "same seed+bots = identical log");
assert.match(d1.hash, /^[0-9a-f]{8}$/);
assert.equal(d1.legs.length, 2);
for (const leg of d1.legs) {
  assert.equal(leg.log.length, 30);
  let cap = [24, 24], score = [0, 0];
  for (const e of leg.log) {
    e.bids.forEach((b, s) => { if (b !== null) assert.ok(validBid(b, e, cap[s] + (e.winner === s ? e.size : 0))); });
    if (e.winner >= 0) {
      assert.equal(e.profit, e.bids[e.winner] - 3 * e.size);
      const other = e.bids[1 - e.winner];
      assert.ok(other === null || e.bids[e.winner] <= other, "lowest valid wins");
      if (other === e.bids[e.winner]) assert.equal(e.winner, 0, "tie -> seat 0");
      cap[e.winner] -= e.size; score[e.winner] += e.profit;
    }
    assert.deepEqual(e.capLeft, cap); assert.deepEqual(e.score, score);
    assert.ok(cap[0] >= 0 && cap[1] >= 0);
  }
}
assert.equal(d1.totalA, d1.legs[0].score[0] + d1.legs[1].score[1], "seat swap totals");
assert.equal(d1.totalB, d1.legs[0].score[1] + d1.legs[1].score[0]);

// all bot pairs deterministic incl. Zufall-fix
for (const a of Object.keys(BOTS)) for (const b of Object.keys(BOTS)) {
  const x = runDuel(a, b, "s42"), y = runDuel(a, b, "s42");
  assert.equal(x.hash, y.hash, `${a} vs ${b} deterministic`);
}
const lb = leaderboard(["league-1", "league-2", "league-3", "league-4", "league-5"]);
assert.equal(lb.length, 4);
for (const r of lb) { assert.equal(r.w + r.d + r.l, r.games); assert.equal(r.pts, 3 * r.w + r.d); }
const cmp = compareVersions("Taktik", 1.0, 0.9, ["ver-1", "ver-2", "ver-3"]);
assert.equal(cmp.opps.length, 3);
assert.equal(cmp.diff, cmp.yTot - cmp.xTot);
console.log("ALL TESTS PASS");
console.log("sample duel Sprint vs Taktik seed arena-1:", d1.totalA, "-", d1.totalB, d1.result, "hash", d1.hash);
console.log("leaderboard:", lb.map(r => `${r.bot} ${r.pts}pts avg${r.avg}`).join(" | "));
console.log("version Taktik X1.0 vs Y0.9:", cmp.xTot, "->", cmp.yTot, "diff", cmp.diff, "changed", cmp.changed.length);
