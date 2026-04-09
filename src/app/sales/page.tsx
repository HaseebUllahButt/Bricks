"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";
import { PlusCircle } from "lucide-react";

export default function SalesPage() {
  const db = useDb();
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [customerName, setCustomerName] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [grade, setGrade] = useState("Awwal");
  const [quantity, setQuantity] = useState<number | "">("");
  const [rate, setRate] = useState<number | "">("");

  useEffect(() => {
    const sub = db.sales.find({ sort: [{ date: "desc" }] }).$.subscribe((docs: any[]) => {
      setSales(docs.map(d => d.toJSON())); setLoading(false);
    });
    return () => sub.unsubscribe();
  }, [db]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = Number(quantity); const r = Number(rate);
    if (!q || !r) return;
    await db.sales.insert({
      id: crypto.randomUUID(), date, customerName: customerName.trim(),
      vehicleNumber: vehicleNumber.trim(), grade, quantity: q, rate: r,
      totalAmount: q * r, timestamp: new Date().toISOString(),
    });
    setCustomerName(""); setVehicleNumber(""); setQuantity(""); setRate(""); setShowForm(false);
  };

  const totalRevenue = sales.reduce((acc, s) => acc + (s.totalAmount || 0), 0);

  if (loading) return <div className="page"><p className="text-muted">Loading sales...</p></div>;

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Sales — Khori Register</h1>
          <p className="page-subtitle">{sales.length} gate passes · Total: <strong>{totalRevenue.toLocaleString()} PKR</strong></p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
          <PlusCircle size={16} />
          {showForm ? "Cancel" : "New Sale"}
        </button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <div className="card-header"><span className="card-title">Record Gate Pass</span></div>
          <form onSubmit={handleSave}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
              <div className="form-group">
                <label className="label">Date</label>
                <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="label">Customer Name *</label>
                <input className="input" type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="label">Vehicle Number</label>
                <input className="input" type="text" value={vehicleNumber} onChange={e => setVehicleNumber(e.target.value)} placeholder="Optional" />
              </div>
              <div className="form-group">
                <label className="label">Grade</label>
                <select className="select" value={grade} onChange={e => setGrade(e.target.value)}>
                  <option value="Awwal">Awwal (Grade 1)</option>
                  <option value="Doyum">Doyum (Grade 2)</option>
                  <option value="Soyum">Soyum (Grade 3)</option>
                  <option value="Khenger">Khenger</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Quantity (Bricks)</label>
                <input className="input" type="number" value={quantity} onChange={e => setQuantity(e.target.value === "" ? "" : Number(e.target.value))} required />
              </div>
              <div className="form-group">
                <label className="label">Rate per Brick / Hazaar</label>
                <input className="input" type="number" value={rate} onChange={e => setRate(e.target.value === "" ? "" : Number(e.target.value))} required />
              </div>
            </div>
            {quantity && rate && (
              <div className="alert alert-info mb-4">
                Total: <strong>{(Number(quantity) * Number(rate)).toLocaleString()} PKR</strong>
              </div>
            )}
            <button type="submit" className="btn btn-primary">Save Gate Pass</button>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Customer</th>
              <th>Grade</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: "center", padding: "2rem", color: "var(--fg-muted)" }}>No sales recorded yet.</td></tr>
            ) : (
              sales.map(s => (
                <tr key={s.id}>
                  <td>{s.date}</td>
                  <td>
                    <div className="font-semibold">{s.customerName}</div>
                    {s.vehicleNumber && <div className="text-xs text-muted">{s.vehicleNumber}</div>}
                  </td>
                  <td><span className="badge badge-info">{s.grade}</span></td>
                  <td>{s.quantity.toLocaleString()}</td>
                  <td>{s.rate}</td>
                  <td><strong>{s.totalAmount.toLocaleString()}</strong></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
