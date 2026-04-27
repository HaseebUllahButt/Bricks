"use client";

import { useState } from "react";
import { useDb, useBranches } from "@/components/DBProvider";
import { AlertCircle, Database, ArrowRight, Loader2, RefreshCw } from "lucide-react";

export default function RegistersPage() {
  const db = useDb();
  const { activeBranch, activeRegisters, activeRegisterId, switchRegister, createRegister } = useBranches();
  const [showModal, setShowModal] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [isRolling, setIsRolling] = useState(false);

  const handleRollForward = async () => {
    if (!newLabel.trim()) return;
    setIsRolling(true);
    try {
      const workers = await db.workers.find().exec();
      const prodLogs = await db.production.find().exec();
      const fuelLogs = await db.fuel.find().exec();
      const salesLogs = await db.sales.find().exec();
      const txs = await db.transactions.find().exec();

      let inv = { kacha: 0, awwal: 0, doyum: 0, soyum: 0, khenger: 0, tota: 0 };
      prodLogs.forEach((d: any) => {
        if (d.voided) return;
        if (d.process === "Pathair")        inv.kacha += d.quantityKacha;
        if (d.process === "Bharai")         inv.kacha -= d.quantityKacha;
        if (d.process === "Kharaba")        inv.kacha -= d.quantityKharaba;
        if (d.process === "Nikasi") {
          inv.awwal += d.quantityAwwal; inv.doyum += d.quantityDoyum;
          inv.soyum += d.quantitySoyum; inv.khenger += d.quantityKhenger; inv.tota += d.quantityTota;
        }
        if (d.process === "Opening_Balance") {
          inv.kacha += d.quantityKacha; inv.awwal += d.quantityAwwal;
          inv.doyum += d.quantityDoyum; inv.soyum += d.quantitySoyum; inv.khenger += d.quantityKhenger;
        }
      });
      salesLogs.forEach((s: any) => {
        if (s.voided) return;
        if (s.grade === "Awwal") inv.awwal -= s.quantity;
        if (s.grade === "Doyum") inv.doyum -= s.quantity;
        if (s.grade === "Soyum") inv.soyum -= s.quantity;
        if (s.grade === "Khenger") inv.khenger -= s.quantity;
      });

      let fuel = { Coal: 0, Diesel: 0, Petrol: 0 };
      fuelLogs.forEach((f: any) => {
        if (f.voided) return;
        if (f.entryType === "Purchase" || f.entryType === "Opening_Balance") fuel[f.fuelType as keyof typeof fuel] += f.quantity;
        else fuel[f.fuelType as keyof typeof fuel] -= f.quantity;
      });

      const workerBalances: Record<string, number> = {};
      txs.forEach((t: any) => {
        if (t.voided) return;
        workerBalances[t.workerId] = (workerBalances[t.workerId] || 0) + t.amount;
      });

      createRegister(newLabel.trim(), {
        workers: workers.map((w: any) => w.toJSON()),
        inventory: inv,
        fuel,
        workerBalances,
        date: new Date().toISOString().split("T")[0],
      });

      setShowModal(false);
      setNewLabel("");
    } catch (err) {
      console.error("Roll forward failed:", err);
      alert("Failed. Check console.");
    } finally {
      setIsRolling(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Registers — {activeBranch.name}</h1>
          <p className="page-subtitle">Seasons within this branch. Each roll-forward carries over workers and stock.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <RefreshCw size={18} /> Roll Forward Season
        </button>
      </div>

      <div className="alert alert-info mb-6">
        <div className="flex gap-3">
          <AlertCircle size={20} />
          <div>
            <strong>Registers are private to this branch</strong>
            <p className="text-sm mt-1">These are the seasons of <strong>{activeBranch.name}</strong> only. Other branches have their own separate registers.</p>
          </div>
        </div>
      </div>

      <div className="section-heading">All Seasons ({activeRegisters.length})</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
        {activeRegisters.map(reg => {
          const isActive = reg.id === activeRegisterId;
          return (
            <div key={reg.id} className="card" style={isActive ? { borderLeft: "4px solid var(--primary)" } : {}}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="card-title">{reg.label}</span>
                    {isActive && <span className="badge badge-success">Active</span>}
                  </div>
                  <div className="text-xs text-muted mt-1">DB: {reg.id}</div>
                </div>
                <Database size={22} className={isActive ? "text-primary opacity-50" : "text-muted opacity-30"} />
              </div>
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted">Created: {new Date(reg.createdAt).toLocaleDateString()}</div>
                {!isActive && (
                  <button className="btn btn-secondary btn-sm flex items-center gap-2" onClick={() => switchRegister(reg.id)}>
                    Load <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="sidebar-overlay open" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="card" style={{ width: "100%", maxWidth: "400px", zIndex: 1000 }}>
            <div className="card-header"><span className="card-title">Roll Forward Season</span></div>
            <div className="p-2">
              <p className="text-sm text-muted mb-4">
                Creates a new season in <strong>{activeBranch.name}</strong>. Active workers, current stock and khata balances will be carried over.
              </p>
              <div className="form-group">
                <label className="label">New Season Label</label>
                <input
                  className="input"
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  placeholder="e.g. Season 2026-B"
                  autoFocus
                />
              </div>
              <div className="flex gap-2 mt-6">
                <button className="btn btn-ghost flex-1" onClick={() => setShowModal(false)}>Cancel</button>
                <button
                  className="btn btn-primary flex-1"
                  onClick={handleRollForward}
                  disabled={isRolling || !newLabel.trim()}
                >
                  {isRolling ? <Loader2 size={18} className="animate-spin" /> : "Roll Forward"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
