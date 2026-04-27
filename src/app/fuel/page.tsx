"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";
import { XCircle } from "lucide-react";

const FUEL_UNITS: Record<string, string> = { Coal: "Tons", Diesel: "Liters", Petrol: "Liters" };

export default function FuelPage() {
  const db = useDb();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"Coal" | "Diesel" | "Petrol">("Coal");
  const [showForm, setShowForm] = useState(false);

  const [summary, setSummary] = useState({
    Coal:   { purchased: 0, consumed: 0, cost: 0 },
    Diesel: { purchased: 0, consumed: 0, cost: 0 },
    Petrol: { purchased: 0, consumed: 0, cost: 0 },
  });

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [entryType, setEntryType] = useState<"Purchase" | "Consumption">("Purchase");
  const [fuelType, setFuelType] = useState<"Coal" | "Diesel" | "Petrol">("Coal");
  const [quantity, setQuantity] = useState<number | "">("");
  const [costPerUnit, setCostPerUnit] = useState<number | "">("");
  const [usedFor, setUsedFor] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const sub = db.fuel.find({ sort: [{ date: "desc" }] }).$.subscribe((docs: any[]) => {
      const entries = docs.map((d: any) => d.toJSON());
      setLogs(entries);
      const s: any = { Coal: { purchased: 0, consumed: 0, cost: 0 }, Diesel: { purchased: 0, consumed: 0, cost: 0 }, Petrol: { purchased: 0, consumed: 0, cost: 0 } };
      entries.forEach((e: any) => {
        if (!e.voided) {
          const ft = e.fuelType;
          if (e.entryType === "Purchase" || e.entryType === "Opening_Balance") { s[ft].purchased += e.quantity; s[ft].cost += e.totalCost || 0; }
          else s[ft].consumed += e.quantity;
        }
      });
      setSummary(s); setLoading(false);
    });
    return () => sub.unsubscribe();
  }, [db]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity); if (!qty) return;
    const cpu = Number(costPerUnit) || 0;
    await db.fuel.insert({
      id: crypto.randomUUID(), date, entryType, fuelType,
      unit: FUEL_UNITS[fuelType], quantity: qty, costPerUnit: cpu,
      totalCost: entryType === "Purchase" ? qty * cpu : 0,
      usedFor, notes, timestamp: new Date().toISOString(),
    });
    setQuantity(""); setCostPerUnit(""); setUsedFor(""); setNotes(""); setShowForm(false);
  };

  const handleVoid = async (id: string) => {
    const reason = prompt("Enter reason for voiding this fuel entry:");
    if (reason === null) return;
    const doc = await db.fuel.findOne(id).exec();
    if (doc) await doc.patch({ voided: true, voidedAt: new Date().toISOString(), voidReason: reason.trim() || "Voided" });
  };

  const filteredLogs = logs.filter(l => l.fuelType === activeTab);
  const s = summary[activeTab];

  if (loading) return <div className="page"><p className="text-muted">Loading fuel records...</p></div>;

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Fuel &amp; Energy</h1>
          <p className="page-subtitle">Track coal, diesel, and petrol stock.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(x => !x)}>
          {showForm ? "Cancel" : "Log Entry"}
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        {(["Coal", "Diesel", "Petrol"] as const).map(ft => {
          const fs = summary[ft]; const u = FUEL_UNITS[ft]; const bal = fs.purchased - fs.consumed;
          return (
            <div key={ft} className="card">
              <div className="stat-label">{ft}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "0.5rem" }}>
                <div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 700, color: bal < 0 ? "var(--danger)" : "var(--fg)", letterSpacing: "-0.02em" }}>
                    {bal.toLocaleString()} <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--fg-muted)" }}>{u}</span>
                  </div>
                  <div className="text-xs text-muted">Balance</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="text-xs text-muted">In: {fs.purchased} {u}</div>
                  <div className="text-xs text-muted">Out: {fs.consumed} {u}</div>
                  {fs.cost > 0 && <div className="text-xs font-semibold" style={{ color: "var(--danger)", marginTop: "0.25rem" }}>{fs.cost.toLocaleString()} PKR</div>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Entry Form */}
      {showForm && (
        <div className="card mb-6">
          <div className="card-header"><span className="card-title">Log Fuel Entry</span></div>
          <form onSubmit={handleSave}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
              <div className="form-group">
                <label className="label">Date</label>
                <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="label">Entry Type</label>
                <select className="select" value={entryType} onChange={e => setEntryType(e.target.value as any)}>
                  <option value="Purchase">Purchase</option>
                  <option value="Consumption">Consumption</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Fuel Type</label>
                <select className="select" value={fuelType} onChange={e => setFuelType(e.target.value as any)}>
                  <option value="Coal">Coal (Tons)</option>
                  <option value="Diesel">Diesel (Liters)</option>
                  <option value="Petrol">Petrol (Liters)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Quantity ({FUEL_UNITS[fuelType]})</label>
                <input className="input" type="number" step={fuelType === "Coal" ? "0.01" : "1"} value={quantity} onChange={e => setQuantity(e.target.value === "" ? "" : Number(e.target.value))} required />
              </div>
              {entryType === "Purchase" ? (
                <div className="form-group">
                  <label className="label">Cost / {FUEL_UNITS[fuelType]}</label>
                  <input className="input" type="number" value={costPerUnit} onChange={e => setCostPerUnit(e.target.value === "" ? "" : Number(e.target.value))} />
                </div>
              ) : (
                <div className="form-group">
                  <label className="label">Used For</label>
                  <input className="input" type="text" placeholder="Gher 5, Tractor-01…" value={usedFor} onChange={e => setUsedFor(e.target.value)} />
                </div>
              )}
              <div className="form-group">
                <label className="label">Notes</label>
                <input className="input" type="text" value={notes} onChange={e => setNotes(e.target.value)} />
              </div>
            </div>
            {entryType === "Purchase" && quantity && costPerUnit && (
              <div className="alert alert-info mb-4">
                Total Cost: <strong>{(Number(quantity) * Number(costPerUnit)).toLocaleString()} PKR</strong>
              </div>
            )}
            <button type="submit" className="btn btn-primary">Save Entry</button>
          </form>
        </div>
      )}

      {/* Tabs per fuel type */}
      <div className="tabs mb-4" style={{ maxWidth: "360px" }}>
        {(["Coal", "Diesel", "Petrol"] as const).map(t => (
          <button key={t} className={`tab ${activeTab === t ? "active" : ""}`} onClick={() => setActiveTab(t)}>
            {t} ({(summary[t].purchased - summary[t].consumed).toLocaleString()})
          </button>
        ))}
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr><th>Date</th><th>Type</th><th>Quantity</th><th>Cost</th><th>Details</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: "center", padding: "2rem", color: "var(--fg-muted)" }}>No {activeTab} records yet.</td></tr>
            ) : (
              filteredLogs.map(log => (
                <tr key={log.id} className={log.voided ? "voided-row" : ""}>
                  <td>
                    <span className={log.voided ? "voided-text" : ""}>{log.date}</span>
                    {log.voided && <div className="text-[10px] text-danger font-bold uppercase mt-1">Voided</div>}
                  </td>
                  <td>
                    <span className={`badge ${log.entryType === "Purchase" ? "badge-success" : "badge-neutral"} ${log.voided ? "voided-text" : ""}`}>
                      {log.entryType}
                    </span>
                  </td>
                  <td>
                    <span className={`font-semibold ${log.voided ? "voided-text" : ""}`}>
                      {log.quantity} {log.unit}
                    </span>
                  </td>
                  <td><span className={log.voided ? "voided-text" : ""}>{log.totalCost > 0 ? `${log.totalCost.toLocaleString()} PKR` : <span className="text-subtle">—</span>}</span></td>
                  <td>
                    <div className={`text-muted ${log.voided ? "voided-text" : ""}`}>{log.usedFor || log.notes || <span className="text-subtle">—</span>}</div>
                    {log.voidReason && <div className="text-xs text-danger mt-1">Reason: {log.voidReason}</div>}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {!log.voided && (
                      <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleVoid(log.id)} title="Void Fuel Entry">
                        <XCircle size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
