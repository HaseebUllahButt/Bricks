"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";
import { Download, Printer, Filter } from "lucide-react";

export default function AuditPage() {
  const db = useDb();
  
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [collections, setCollections] = useState({
    workers: true, transactions: true, production: true, sales: true, fuel: true
  });
  
  useEffect(() => {
    // We only need to fetch all collections since this is a local app
    // We don't subscribe to all individually unless we want live updates.
    // Let's do a one-time fetch to prevent React render loops, with a refresh mechanism if needed.
    loadAllData();
  }, [db]);

  const loadAllData = async () => {
    setLoading(true);
    const workers = await db.workers.find().exec();
    const txs = await db.transactions.find().exec();
    const prod = await db.production.find().exec();
    const sales = await db.sales.find().exec();
    const fuel = await db.fuel.find().exec();

    let combined: any[] = [];

    workers.forEach(w => {
      combined.push({
        _collection: "worker", _label: "Worker Registered", 
        id: w.id, date: w.createdAt?.split("T")[0] || "", timestamp: w.createdAt,
        details: `Registered ${w.name} (${w.role})`, typeBadge: "badge-neutral",
        voided: false, amountStr: w.leftAt ? "Left" : "Active"
      });
      if (w.leftAt) {
        combined.push({
          _collection: "worker", _label: "Worker Departed",
          id: w.id + "-depart", date: w.leftAt, timestamp: w.leftAt,
          details: `${w.name} left. Reason: ${w.leftReason || "None"}`, typeBadge: "badge-danger",
          voided: false, amountStr: ""
        });
      }
    });

    txs.forEach(t => {
      let label = t.type.replace("_", " ");
      combined.push({
        _collection: "transactions", _label: label,
        id: t.id, date: t.date, timestamp: t.timestamp,
        details: `Worker ${t.workerId.substring(0, 5)}... ${t.notes || ""}`, typeBadge: "badge-warning",
        voided: t.voided, voidReason: t.voidReason, amountStr: `${t.amount} PKR`
      });
    });

    prod.forEach(p => {
      combined.push({
        _collection: "production", _label: p.process,
        id: p.id, date: p.date, timestamp: p.timestamp,
        details: p.process === "Pathair" ? `${p.quantityKacha} Kacha` : p.process === "Bharai" ? `Chamber ${p.chamberId}: ${p.quantityKacha}` : p.process === "Nikasi" ? `Chamber ${p.chamberId}` : `${p.quantityKharaba} Rain Loss`,
        typeBadge: "badge-primary",
        voided: p.voided, voidReason: p.voidReason, amountStr: ""
      });
    });

    sales.forEach(s => {
      combined.push({
        _collection: "sales", _label: "Gate Pass",
        id: s.id, date: s.date, timestamp: s.timestamp,
        details: `${s.customerName} - ${s.quantity} ${s.grade}`, typeBadge: "badge-success",
        voided: s.voided, voidReason: s.voidReason, amountStr: `${s.totalAmount} PKR`
      });
    });

    fuel.forEach(f => {
      combined.push({
        _collection: "fuel", _label: `${f.fuelType} ${f.entryType}`,
        id: f.id, date: f.date, timestamp: f.timestamp,
        details: `${f.quantity} ${f.unit} ${f.usedFor || f.notes || ""}`, typeBadge: "badge-neutral",
        voided: f.voided, voidReason: f.voidReason, amountStr: f.totalCost > 0 ? `${f.totalCost} PKR` : ""
      });
    });

    // Sort descending by timestamp
    combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setLogs(combined);
    setLoading(false);
  };

  const handleExportCSV = () => {
    let csv = "Date,Collection,Action,Details,Amount,Voided,Void Reason\n";
    filteredLogs.forEach(l => {
      csv += `${l.date},${l._collection},${l._label},"${l.details}","${l.amountStr}",${l.voided},"${l.voidReason || ""}"\n`;
    });
    
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Munshi_Audit_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const filteredLogs = logs.filter(l => {
    if (!collections[l._collection as keyof typeof collections]) return false;
    if (startDate && l.date < startDate) return false;
    if (endDate && l.date > endDate) return false;
    return true;
  });

  return (
    <div className="page">
      <div className="page-header flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="page-title">Audit Trail</h1>
          <p className="page-subtitle">Immutable log of all register activities.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={16} /> Print</button>
          <button className="btn btn-primary" onClick={handleExportCSV}><Download size={16} /> Export CSV</button>
        </div>
      </div>

      <div className="card mb-6 form-group-row">
        <div className="flex items-center gap-2 mb-4 font-semibold text-sm"><Filter size={16} /> Filters</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
          <div className="form-group">
            <label className="label">Start Date</label>
            <input className="input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label">End Date</label>
            <input className="input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div className="form-group" style={{ gridColumn: "1 / -1" }}>
            <label className="label">Collections</label>
            <div className="flex flex-wrap gap-4">
              {(Object.keys(collections) as Array<keyof typeof collections>).map(k => (
                <label key={k} className="flex items-center gap-2 cursor-pointer text-sm">
                  <input type="checkbox" checked={collections[k]} onChange={e => setCollections(p => ({ ...p, [k]: e.target.checked }))} />
                  <span className="capitalize">{k}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center p-8 text-muted">Compiling audit trail...</div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Collection</th>
                <th>Details</th>
                <th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr><td colSpan={4} className="text-center p-6 text-muted">No records match filters.</td></tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className={log.voided ? "voided-row" : ""}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className={log.voided ? "voided-text" : ""}>{log.date}</span>
                      {log.voided && <div className="text-[10px] text-danger font-bold uppercase mt-1">Voided</div>}
                    </td>
                    <td>
                      <span className={`badge ${log.typeBadge} ${log.voided ? "voided-text" : ""}`}>{log._label}</span>
                    </td>
                    <td>
                      <div className={log.voided ? "voided-text" : ""}>{log.details}</div>
                      {log.voided && <div className="text-xs text-danger mt-1">Reason: {log.voidReason}</div>}
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <span className={`font-semibold ${log.voided ? "voided-text text-muted" : ""}`}>{log.amountStr}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
