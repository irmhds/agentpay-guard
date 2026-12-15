// AgentPay Guard — policy engine for AI-agent payments on Stellar.
// The owner sets the rails once; the agent can only pay inside them.
// Pure logic, no keys: signing happens only after check() approves
// AND the owner confirms (On-Chain Safety Rails).

export class AgentPayGuard {
  constructor(policy) {
    this.policy = {
      maxPerPayment: policy.maxPerPayment,     // XLM, per single payment
      maxPerDay: policy.maxPerDay,             // XLM, rolling 24h total
      allowlist: new Set(policy.allowlist),    // destination addresses
      requireMemo: policy.requireMemo ?? true, // every payment states why
    };
    this.ledger = []; // {to, amount, memo, at, hash?}
  }

  spentLast24h(now = Date.now()) {
    return this.ledger
      .filter(e => now - e.at < 24 * 3600 * 1000)
      .reduce((s, e) => s + e.amount, 0);
  }

  // Returns {ok:true} or {ok:false, reason} — never throws on bad input.
  check({ to, amount, memo }, now = Date.now()) {
    if (!/^G[A-Z2-7]{55}$/.test(to || ""))
      return { ok: false, reason: "Alamat tujuan tidak valid" };
    if (!(amount > 0) || !Number.isFinite(amount))
      return { ok: false, reason: "Jumlah harus lebih dari 0" };
    if (!this.policy.allowlist.has(to))
      return { ok: false, reason: "Tujuan tidak ada di allowlist pemilik" };
    if (amount > this.policy.maxPerPayment)
      return { ok: false, reason: `Melebihi batas per pembayaran (${this.policy.maxPerPayment} XLM)` };
    if (this.spentLast24h(now) + amount > this.policy.maxPerDay)
      return { ok: false, reason: `Melebihi batas harian (${this.policy.maxPerDay} XLM/24 jam)` };
    if (this.policy.requireMemo && !(memo || "").trim())
      return { ok: false, reason: "Memo wajib: setiap pembayaran harus menyebut alasannya" };
    return { ok: true };
  }

  record(entry) { this.ledger.push({ ...entry, at: entry.at ?? Date.now() }); }

  // Audit export: every payment the guard let through, CSV for the owner.
  auditCsv() {
    const rows = [["at", "to", "amount_xlm", "memo", "hash"],
      ...this.ledger.map(e => [new Date(e.at).toISOString(), e.to,
        e.amount, e.memo ?? "", e.hash ?? ""])];
    return rows.map(r => r.map(c =>
      `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\n");
  }

  remainingToday(now = Date.now()) {
    return Math.max(0, this.policy.maxPerDay - this.spentLast24h(now));
  }
}
