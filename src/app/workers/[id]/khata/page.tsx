"use client";

import { useEffect, useState, use } from "react";
import { useDb } from "@/components/DBProvider";
import { ArrowLeft, TrendingDown, TrendingUp } from "lucide-react";

const TYPE_LABELS: Record<string, string> = {
  Peshgi_Given:  "Peshgi (Advance)",
  Kharchi_Given: "Kharchi (Allowance)",
  Earnings_Added:"Earnings (Production)",
  Settlement:    "Settlement",
};
const TYPE_BADGES: Record<string, string> = {
  Peshgi_Given:  "badge-danger",
  Kharchi_Given: "badge-warning",
  Earnings_Added:"badge-success",
  Settlement:    "badge-info",
};

export default function WorkerKhataPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: workerId } = use(params);
  const db = useDb();
  const [worker, setWorker] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState("Kharchi_Given");
  const [amount, setAmount] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    const loadData = async () => {
      const wDoc = await db.workers.findOne(workerId).exec();
      if (wDoc) setWorker(wDoc.toJSON());
      const sub = db.transactions.find({ selector: { workerId }, sort: [{ date: "desc" }] })
        .$.subscribe((docs: any[]) => { setTransactions(docs.map(d => d.toJSON())); setLoading(false); });
      return () => sub.unsubscribe();
    };
    loadData();
  }, [db, workerId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount); if (!amt) return;
    // Earnings and Settlement reduce debt (negative); Peshgi/Kharchi increase debt (positive)
    const finalAmount = (type === "Earnings_Added" || type === "Settlement") ? -Math.abs(amt) : Math.abs(amt);
    await db.transactions.insert({
      id: crypto.randomUUID(), workerId, date, type, amount: finalAmount, notes: notes.trim(),
      timestamp: new Date().toISOString(),
    });
    setAmount(""); setNotes("");
  };

  if (loading) return <div className="page"><p className="text-muted">Loading ledger...</p></div>;
  if (!worker) return <div className="page"><p className="text-danger">Worker not found.</p></div>;

  // Net balance: positive = worker owes money (debt), negative = kiln owes worker (credit)
  const balance = transactions.reduce((acc, t) => acc + t.amount, 0);
  const totalDebt     = transactions.filter(t => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const totalEarnings = transactions.filter(t => t.amount < 0).reduce((a, t) => a + Math.abs(t.amount), 0);

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center gap-3 mb-1">
          <a href="/workers" className="btn btn-ghost btn-sm"><ArrowLeft size={16} /> Workers</a>
        </div>
        <h1 className="page-title">Khata — {worker.name}</h1>
        <p className="page-subtitle">{worker.role}{worker.toli ? ` · ${worker.toli}` : ""}</p>
      </div>

      {/* Balance Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        <div className="stat-card" style={{ borderLeft: `4px solid ${balance >= 0 ? "var(--danger)" : "var(--success)"}` }}>
          <div className="stat-label">Net Balance</div>
          <div className="stat-value" style={{ color: balance >= 0 ? "var(--danger)" : "var(--success)" }}>
            {Math.abs(balance).toLocaleString()} <span className="stat-unit">PKR</span>
          </div>
          <div className="stat-desc">
            {balance > 0 ? "Worker owes the kiln" : balance < 0 ? "Kiln owes the worker" : "Settled — zero balance"}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label flex items-center gap-2"><TrendingDown size={14} /> Total Debt</div>
          <div className="stat-value" style={{ color: "var(--danger)" }}>{totalDebt.toLocaleString()} <span className="stat-unit">PKR</span></div>
          <div className="stat-desc">Peshgi + Kharchi</div>
        </div>
        <div className="stat-card">
          <div className="stat-label flex items-center gap-2"><TrendingUp size={14} /> Total Earnings</div>
          <div className="stat-value" style={{ color: "var(--success)" }}>{totalEarnings.toLocaleString()} <span className="stat-unit">PKR</span></div>
          <div className="stat-desc">Production income</div>
        </div>
      </div>

      {/* Add transaction form */}
      <div className="card mb-6">
        <div className="card-header"><span className="card-title">Add Transaction</span></div>
        <form onSubmit={handleAdd}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
            <div className="form-group">
              <label className="label">Date</label>
              <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="label">Type</label>
              <select className="select" value={type} onChange={e => setType(e.target.value)}>
                <option value="Peshgi_Given">Peshgi (Advance)</option>
                <option value="Kharchi_Given">Kharchi (Allowance)</option>
                <option value="Earnings_Added">Earnings (Production)</option>
                <option value="Settlement">Settlement</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Amount (PKR)</label>
              <input className="input" type="number" value={amount} onChange={e => setAmount(e.target.value === "" ? "" : Number(e.target.value))} required />
            </div>
            <div className="form-group">
              <label className="label">Notes</label>
              <input className="input" type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional" />
            </div>
          </div>
          <div className="hint mb-4">
            Earnings &amp; Settlement amounts are treated as debt reduction (credit) automatically.
          </div>
          <button type="submit" className="btn btn-primary">Add Transaction</button>
        </form>
      </div>

      {/* Ledger table */}
      <div className="table-container">
        <table>
          <thead>
            <tr><th>Date</th><th>Type</th><th>Amount</th><th>Notes</th></tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr><td colSpan={4} style={{ textAlign: "center", padding: "2rem", color: "var(--fg-muted)" }}>No transactions yet.</td></tr>
            ) : (
              transactions.map(t => (
                <tr key={t.id}>
                  <td>{t.date}</td>
                  <td><span className={`badge ${TYPE_BADGES[t.type] || "badge-neutral"}`}>{TYPE_LABELS[t.type] || t.type}</span></td>
                  <td className="font-semibold" style={{ color: t.amount > 0 ? "var(--danger)" : "var(--success)" }}>
                    {t.amount > 0 ? `+${t.amount.toLocaleString()}` : t.amount.toLocaleString()} PKR
                  </td>
                  <td className="text-muted">{t.notes || <span className="text-subtle">—</span>}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
