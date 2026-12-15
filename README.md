# AgentPay Guard

**AI agents can pay. Owners set the rails.**

AgentPay Guard is a policy engine that sits between an AI agent and
its Stellar wallet. The owner configures the rules once — per-payment
cap, rolling 24h cap, destination allowlist, mandatory memo — and the
agent can only ever pay inside those rails. Anything outside is
refused before signing, with a human-readable reason.

## Why

Agents that hold wallets are useful (paying for hosting, APIs, data)
and dangerous (one prompt injection or bug can drain the wallet).
AgentPay Guard applies on-chain safety rails in code: user-funds-only,
allowlisted recipients, exact caps instead of unlimited approvals,
fail-closed on garbage input, and a memo on every payment so the
ledger explains itself.

## Run it

```bash
npm install
node test.mjs          # 7/7 policy checks
node demo-testnet.mjs  # real guarded payment on Stellar testnet
```

Demo transaction (testnet, no real value):
https://stellar.expert/explorer/testnet/tx/18c4741a0cd767f42fa2d274355e1d77b0a776718dd9ceb0b5b9eeedd8921c94

## How it works

`guard.js` is pure logic with no keys. `check({to, amount, memo})`
returns `{ok:true}` or `{ok:false, reason}`. Only approved payments
are built, signed, and submitted via Horizon; every payment is
recorded in the guard's ledger for the rolling daily cap.

Built for Stellar Hacks: Full Orbit.
