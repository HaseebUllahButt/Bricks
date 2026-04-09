"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";
import { UserPlus, CheckCircle, XCircle } from "lucide-react";

interface WorkerDoc {
  id: string; name: string; role: string;
  toli: string; active: boolean; dailyWage: number; moldingRate: number;
}

export default function WorkersPage() {
  const db = useDb();
  const [workers, setWorkers] = useState<WorkerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [role, setRole] = useState("Pathera");
  const [toli, setToli] = useState("");
  const [dailyWage, setDailyWage] = useState<number | "">("");
  const [moldingRate, setMoldingRate] = useState<number | "">("");

  useEffect(() => {
    const sub = db.workers.find({ sort: [{ name: "asc" }] }).$.subscribe((docs: any[]) => {
      setWorkers(docs.map(d => d.toJSON()));
      setLoading(false);
    });
    return () => sub.unsubscribe();
  }, [db]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await db.workers.insert({
      id: crypto.randomUUID(),
      name: name.trim(), role, toli: toli.trim(),
      dailyWage: Number(dailyWage) || 0,
      moldingRate: Number(moldingRate) || 0,
      active: true,
      createdAt: new Date().toISOString(),
    });
    setName(""); setToli(""); setDailyWage(""); setMoldingRate(""); setShowForm(false);
  };

  const toggleStatus = async (id: string, current: boolean) => {
    const doc = await db.workers.findOne(id).exec();
    if (doc) await doc.patch({ active: !current });
  };

  if (loading) return <div className="page"><p className="text-muted">Loading workers...</p></div>;

  const active = workers.filter(w => w.active);
  const inactive = workers.filter(w => !w.active);

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Workers</h1>
          <p className="page-subtitle">{active.length} active · {inactive.length} inactive this season</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
          <UserPlus size={16} />
          {showForm ? "Cancel" : "Add Worker"}
        </button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <div className="card-header">
            <span className="card-title">New Worker</span>
          </div>
          <form onSubmit={handleAdd}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
              <div className="form-group">
                <label className="label">Full Name *</label>
                <input className="input" type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Worker name" />
              </div>
              <div className="form-group">
                <label className="label">Role *</label>
                <select className="select" value={role} onChange={e => setRole(e.target.value)}>
                  <option value="Pathera">Pathera (Molding)</option>
                  <option value="Bharai">Bharai (Loading)</option>
                  <option value="Jalai">Jalai (Firing)</option>
                  <option value="Nikasi">Nikasi (Unloading)</option>
                  <option value="Driver">Driver</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Toli (Group)</label>
                <input className="input" type="text" value={toli} onChange={e => setToli(e.target.value)} placeholder="e.g. Ahmed Toli" />
              </div>
              <div className="form-group">
                <label className="label">Daily Wage (PKR)</label>
                <input className="input" type="number" value={dailyWage} onChange={e => setDailyWage(e.target.value === "" ? "" : Number(e.target.value))} placeholder="0" />
              </div>
              <div className="form-group">
                <label className="label">Molding Rate (PKR / Hazaar)</label>
                <input className="input" type="number" value={moldingRate} onChange={e => setMoldingRate(e.target.value === "" ? "" : Number(e.target.value))} placeholder="0" />
                <span className="hint">Auto-earnings on Pathair entry</span>
              </div>
            </div>
            <button type="submit" className="btn btn-primary">Save Worker</button>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Toli</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {workers.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--fg-muted)", padding: "2rem" }}>No workers yet. Add one above.</td></tr>
            ) : (
              workers.map(w => (
                <tr key={w.id}>
                  <td><span className="font-semibold">{w.name}</span></td>
                  <td><span className="badge badge-neutral">{w.role}</span></td>
                  <td>{w.toli || <span className="text-subtle">—</span>}</td>
                  <td>
                    {w.active
                      ? <span className="badge badge-success"><CheckCircle size={12} /> Active</span>
                      : <span className="badge badge-neutral"><XCircle size={12} /> Inactive</span>}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <a href={`/workers/${w.id}/khata`} className="btn btn-sm btn-secondary">Khata</a>
                      <button className="btn btn-sm btn-ghost" onClick={() => toggleStatus(w.id, w.active)}>
                        {w.active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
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
