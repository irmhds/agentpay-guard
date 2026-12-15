import { AgentPayGuard } from "./guard.js";
import assert from "node:assert";

const OWNER_FRIEND = "G" + "A".repeat(55);
const STRANGER = "G" + "B".repeat(55);
const g = new AgentPayGuard({
  maxPerPayment: 50, maxPerDay: 120, allowlist: [OWNER_FRIEND],
});

// inside the rails
assert.equal(g.check({ to: OWNER_FRIEND, amount: 25, memo: "bayar hosting" }).ok, true);
// stranger destination blocked
assert.equal(g.check({ to: STRANGER, amount: 1, memo: "x" }).ok, false);
// per-payment cap
assert.equal(g.check({ to: OWNER_FRIEND, amount: 51, memo: "x" }).ok, false);
// memo required
assert.equal(g.check({ to: OWNER_FRIEND, amount: 1, memo: "" }).ok, false);
// daily cap accumulates
g.record({ to: OWNER_FRIEND, amount: 50, memo: "a" });
g.record({ to: OWNER_FRIEND, amount: 50, memo: "b" });
assert.equal(g.check({ to: OWNER_FRIEND, amount: 21, memo: "c" }).ok, false);
assert.equal(g.check({ to: OWNER_FRIEND, amount: 20, memo: "c" }).ok, true);
// garbage input fails closed
assert.equal(g.check({ to: "nope", amount: -5 }).ok, false);

// remaining budget + audit export
assert.equal(g.remainingToday(), 20);
const csv = g.auditCsv();
assert.ok(csv.startsWith('"at","to","amount_xlm","memo","hash"'));
assert.equal(csv.split("\n").length, 3);

console.log("AgentPay Guard: 10/10 checks passed");
