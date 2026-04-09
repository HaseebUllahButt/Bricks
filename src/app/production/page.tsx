"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";
import { AlertTriangle } from "lucide-react";

const TABS = ["Pathair", "Bharai", "Nikasi", "Kharaba"] as const;
type Tab = typeof TABS[number];

export default function ProductionPage() {
  const db = useDb();
  const [workers, setWorkers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [tab, setTab] = useState<Tab>("Pathair");
  const [bharaiBaseline, setBharaiBaseline] = useState(0);

  // Form
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [workerId, setWorkerId] = useState("");
  const [chamberId, setChamberId] = useState("");
  const [qty, setQty] = useState<number | "">("");
  const [awwal, setAwwal] = useState<number | "">(""); const [doyum, setDoyum] = useState<number | "">("");
  const [soyum, setSoyum] = useState<number | "">("");;  const [khenger, setKhenger] = useState<number | "">("");
  const [tota, setTota] = useState<number | "">(""); const [kharaba, setKharaba] = useState<number | "">("");

  useEffect(() => {
    const s1 = db.workers.find({ selector: { active: true }, sort: [{ name: "asc" }] }).$.subscribe((d: any[]) => setWorkers(d.map(x => x.toJSON())));
    const s2 = db.production.find({ sort: [{ date: "desc" }], limit: 100 }).$.subscribe((d: any[]) => setLogs(d.map(x => x.toJSON())));
    return () => { s1.unsubscribe(); s2.unsubscribe(); };
  }, [db]);

  useEffect(() => {
    if (tab === "Nikasi" && chamberId) {
      db.production.findOne({ selector: { chamberId, process: "Bharai" }, sort: [{ date: "desc" }] })
        .exec().then((d: any) => setBharaiBaseline(d ? d.quantityKacha : 0));
    } else setBharaiBaseline(0);
  }, [db, tab, chamberId]);

  const resetQtys = () => { setQty(""); setAwwal(""); setDoyum(""); setSoyum(""); setKhenger(""); setTota(""); setKharaba(""); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: any = { id: crypto.randomUUID(), date, process: tab, timestamp: new Date().toISOString() };

    if (tab === "Pathair") {
      const q = Math.floor(Number(qty));
      entry.workerId = workerId; entry.quantityKacha = q;
      const worker = workers.find(w => w.id === workerId);
      if (worker?.moldingRate > 0) {
        const earning = Math.floor((q / 1000) * worker.moldingRate);
        entry.earningsGenerated = earning;
        await db.transactions.insert({
          id: crypto.randomUUID(), workerId, date, type: "Earnings_Added",
          amount: -earning, notes: `Pathair: ${q.toLocaleString()} bricks`, timestamp: new Date().toISOString(),
        });
      }
    } else if (tab === "Bharai") {
      entry.chamberId = chamberId; entry.quantityKacha = Math.floor(Number(qty));
    } else if (tab === "Nikasi") {
      entry.chamberId = chamberId;
      entry.quantityAwwal = Math.floor(Number(awwal) || 0); entry.quantityDoyum = Math.floor(Number(doyum) || 0);
      entry.quantitySoyum = Math.floor(Number(soyum) || 0); entry.quantityKhenger = Math.floor(Number(khenger) || 0);
      entry.quantityTota = Math.floor(Number(tota) || 0);
    } else {
      entry.quantityKharaba = Math.floor(Number(kharaba));
    }

    await db.production.insert(entry);
    resetQtys();
  };

  const filteredLogs = logs.filter(l => l.process === tab);

  const totalNikasi = Math.floor(Number(awwal) || 0) + Math.floor(Number(doyum) || 0) +
                      Math.floor(Number(soyum) || 0) + Math.floor(Number(khenger) || 0) + Math.floor(Number(tota) || 0);
  const discrepancy = bharaiBaseline > 0 ? bharaiBaseline - totalNikasi : 0;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Production Register</h1>
        <p className="page-subtitle">Log Pathair, Bharai, Nikasi, and rain losses.</p>
      </div>

      {/* Tabs */}
      <div className="tabs mb-6" style={{ maxWidth: "480px" }}>
        {TABS.map(t => (
          <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {/* Entry Form */}
      <div className="card mb-6">
        <div className="card-header">
          <span className="card-title">Log {tab}</span>
        </div>
        <form onSubmit={handleSave}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
            <div className="form-group">
              <label className="label">Date</label>
              <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} required />
            </div>
            {tab === "Pathair" && (
              <div className="form-group">
                <label className="label">Worker *</label>
                <select className="select" value={workerId} onChange={e => setWorkerId(e.target.value)} required>
                  <option value="">Select Worker</option>
                  {workers.map(w => <option key={w.id} value={w.id}>{w.name}{w.toli ? ` (${w.toli})` : ""}</option>)}
                </select>
              </div>
            )}
            {(tab === "Bharai" || tab === "Nikasi") && (
              <div className="form-group">
                <label className="label">Chamber #</label>
                <input className="input" type="text" placeholder="e.g. 12" value={chamberId} onChange={e => setChamberId(e.target.value)} required />
              </div>
            )}
            {(tab === "Pathair" || tab === "Bharai") && (
              <div className="form-group">
                <label className="label">Kacha Bricks</label>
                <input className="input" type="number" value={qty} onChange={e => setQty(e.target.value === "" ? "" : Number(e.target.value))} required />
              </div>
            )}
            {tab === "Kharaba" && (
              <div className="form-group">
                <label className="label">Kacha Bricks Lost</label>
                <input className="input" type="number" value={kharaba} onChange={e => setKharaba(e.target.value === "" ? "" : Number(e.target.value))} required />
              </div>
            )}
          </div>

          {tab === "Nikasi" && (
            <>
              {bharaiBaseline > 0 && (
                <div className={`alert ${discrepancy > 0 ? "alert-warning" : "alert-success"} mb-4`}>
                  {discrepancy > 0 ? <AlertTriangle size={16} /> : null}
                  <div>
                    <strong>Bharai Baseline: {bharaiBaseline.toLocaleString()} bricks</strong>
                    {discrepancy > 0
                      ? ` · Discrepancy: ${discrepancy.toLocaleString()} bricks unaccounted for.`
                      : " · No discrepancy so far."}
                  </div>
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                {([["Awwal (G1)", awwal, setAwwal], ["Doyum (G2)", doyum, setDoyum], ["Soyum (G3)", soyum, setSoyum], ["Khenger", khenger, setKhenger], ["Tota", tota, setTota]] as any[]).map(([label, val, setter]) => (
                  <div className="form-group" key={label}>
                    <label className="label">{label}</label>
                    <input className="input" type="number" value={val} onChange={(e: any) => setter(e.target.value === "" ? "" : Number(e.target.value))} />
                  </div>
                ))}
                <div className="form-group">
                  <label className="label">Total</label>
                  <input className="input" value={totalNikasi.toLocaleString()} readOnly style={{ background: "var(--surface-2)", color: "var(--fg-muted)" }} />
                </div>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary">Save {tab} Log</button>
        </form>
      </div>

      {/* Log table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Details</th>
              <th>Quantities</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr><td colSpan={3} style={{ textAlign: "center", padding: "2rem", color: "var(--fg-muted)" }}>No {tab} logs yet.</td></tr>
            ) : (
              filteredLogs.map(log => (
                <tr key={log.id}>
                  <td>{log.date}</td>
                  <td>
                    {log.process === "Pathair" && <span className="font-semibold">{workers.find(w => w.id === log.workerId)?.name || "N/A"}</span>}
                    {(log.process === "Bharai" || log.process === "Nikasi") && <span>Chamber <strong>#{log.chamberId}</strong></span>}
                    {log.process === "Kharaba" && <span className="text-danger">Rain Loss</span>}
                  </td>
                  <td className="text-sm">
                    {log.process === "Pathair" && `${log.quantityKacha?.toLocaleString()} Kacha${log.earningsGenerated > 0 ? ` · Earning: ${log.earningsGenerated?.toLocaleString()} PKR` : ""}`}
                    {log.process === "Bharai" && `${log.quantityKacha?.toLocaleString()} Kacha loaded`}
                    {log.process === "Kharaba" && `${log.quantityKharaba?.toLocaleString()} lost`}
                    {log.process === "Nikasi" && (
                      <span>
                        A:{log.quantityAwwal} D:{log.quantityDoyum} S:{log.quantitySoyum} K:{log.quantityKhenger} T:{log.quantityTota}
                      </span>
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
