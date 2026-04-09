"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";

const STATUS_OPTIONS = ["Present", "Half-day", "Absent"] as const;
type Status = typeof STATUS_OPTIONS[number];

const STATUS_SHORT: Record<Status, string> = { Present: "P", "Half-day": "H", Absent: "A" };
const STATUS_BADGE: Record<Status, string> = { Present: "badge-success", "Half-day": "badge-warning", Absent: "badge-danger" };

export default function AttendancePage() {
  const db = useDb();
  const [workers, setWorkers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, any>>({});
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const subW = db.workers.find({ selector: { active: true }, sort: [{ name: "asc" }] }).$.subscribe((docs: any[]) => {
      setWorkers(docs.map(d => d.toJSON()));
      setLoading(false);
    });
    return () => subW.unsubscribe();
  }, [db]);

  useEffect(() => {
    const subA = db.attendance.find({ selector: { date } }).$.subscribe((docs: any[]) => {
      const map: Record<string, any> = {};
      docs.forEach(d => { map[d.workerId] = d.toJSON(); });
      setAttendance(map);
    });
    return () => subA.unsubscribe();
  }, [db, date]);

  const mark = async (workerId: string, status: Status) => {
    const existing = await db.attendance.findOne({ selector: { workerId, date } }).exec();
    if (existing) { await existing.patch({ status }); }
    else {
      await db.attendance.insert({
        id: crypto.randomUUID(), workerId, date, status,
        kharchi: 0, timestamp: new Date().toISOString(),
      });
    }
  };

  const setKharchi = async (workerId: string, kharchi: number) => {
    const existing = await db.attendance.findOne({ selector: { workerId, date } }).exec();
    if (existing) { await existing.patch({ kharchi }); }
    else {
      await db.attendance.insert({
        id: crypto.randomUUID(), workerId, date, status: "Present",
        kharchi, timestamp: new Date().toISOString(),
      });
    }
  };

  const presentCount = workers.filter(w => attendance[w.id]?.status === "Present").length;
  const halfCount    = workers.filter(w => attendance[w.id]?.status === "Half-day").length;
  const absentCount  = workers.filter(w => attendance[w.id]?.status === "Absent").length;

  if (loading) return <div className="page"><p className="text-muted">Loading...</p></div>;

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 className="page-title">Daily Hazri</h1>
          <p className="page-subtitle">
            <span className="badge badge-success" style={{ marginRight: "0.375rem" }}>P: {presentCount}</span>
            <span className="badge badge-warning" style={{ marginRight: "0.375rem" }}>H: {halfCount}</span>
            <span className="badge badge-danger">A: {absentCount}</span>
          </p>
        </div>
        <div className="form-group" style={{ minWidth: "160px" }}>
          <label className="label">Date</label>
          <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Worker</th>
              <th>Mark Status</th>
              <th>Kharchi (PKR)</th>
            </tr>
          </thead>
          <tbody>
            {workers.length === 0 ? (
              <tr><td colSpan={3} style={{ textAlign: "center", padding: "2rem", color: "var(--fg-muted)" }}>No active workers. Add workers first.</td></tr>
            ) : (
              workers.map(w => {
                const rec = attendance[w.id];
                const currentStatus = rec?.status as Status | undefined;
                return (
                  <tr key={w.id}>
                    <td>
                      <div className="font-semibold">{w.name}</div>
                      <div className="text-xs text-muted">{w.role}{w.toli ? ` · ${w.toli}` : ""}</div>
                    </td>
                    <td>
                      <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
                        {STATUS_OPTIONS.map(s => (
                          <button
                            key={s}
                            onClick={() => mark(w.id, s)}
                            className={`btn btn-sm ${currentStatus === s ? "btn-primary" : "btn-secondary"}`}
                            title={s}
                          >
                            {STATUS_SHORT[s]}
                          </button>
                        ))}
                        {currentStatus && (
                          <span className={`badge ${STATUS_BADGE[currentStatus]}`}>{currentStatus}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <input
                        className="input"
                        type="number"
                        style={{ width: "100px" }}
                        placeholder="0"
                        value={rec?.kharchi || ""}
                        onChange={e => setKharchi(w.id, Number(e.target.value))}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
