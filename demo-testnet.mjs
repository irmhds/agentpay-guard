// Demo: a guarded payment on Stellar TESTNET (no real value).
// Creates two throwaway testnet accounts, funds one via Friendbot,
// runs the payment through AgentPay Guard, then submits it.
import * as StellarSdk from "@stellar/stellar-sdk";
import { AgentPayGuard } from "./guard.js";

const server = new StellarSdk.Horizon.Server("https://horizon-testnet.stellar.org");
const agent = StellarSdk.Keypair.random();       // the AI agent's wallet
const vendor = StellarSdk.Keypair.random();      // an allowlisted payee

const guard = new AgentPayGuard({
  maxPerPayment: 50, maxPerDay: 120, allowlist: [vendor.publicKey()],
});

async function fund(kp) {
  const r = await fetch("https://friendbot.stellar.org?addr=" + kp.publicKey());
  if (!r.ok) throw new Error("friendbot failed");
}

await fund(agent); await fund(vendor);
const payment = { to: vendor.publicKey(), amount: 25, memo: "bayar hosting" };
const verdict = guard.check(payment);
console.log("Guard verdict:", verdict);
if (!verdict.ok) process.exit(1);

const acc = await server.loadAccount(agent.publicKey());
const tx = new StellarSdk.TransactionBuilder(acc, {
  fee: StellarSdk.BASE_FEE, networkPassphrase: StellarSdk.Networks.TESTNET })
  .addOperation(StellarSdk.Operation.payment({
    destination: payment.to, asset: StellarSdk.Asset.native(),
    amount: String(payment.amount) }))
  .addMemo(StellarSdk.Memo.text(payment.memo))
  .setTimeout(60).build();
tx.sign(agent);
const res = await server.submitTransaction(tx);
guard.record({ ...payment, hash: res.hash });
console.log("Paid 25 XLM (testnet). Tx:", res.hash);
console.log("Explorer: https://stellar.expert/explorer/testnet/tx/" + res.hash);

// And a payment the guard must refuse:
console.log("Stranger payment verdict:",
  guard.check({ to: StellarSdk.Keypair.random().publicKey(), amount: 1, memo: "x" }));
