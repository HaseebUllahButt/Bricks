"use client";

import { useState } from "react";
import { useBranches } from "@/components/DBProvider";
import { createBranch } from "@/lib/branches";
import { Building2, Plus, ArrowRight, CheckCircle2, Database } from "lucide-react";

export default function BranchesPage() {
  const { allBranches, activeBranch, activeRegisterId, switchBranch } = useBranches();
  const [showModal, setShowModal] = useState(false);
  const [branchName, setBranchName] = useState("");
  const [regName, setRegName] = useState("Season 1");

  const handleCreate = () => {
    if (!branchName.trim()) return;
    createBranch(branchName.trim(), regName.trim() || "Season 1");
    // Switch to the newly created branch (it's now the activeBranchId in localStorage)
    // We need to reload to reflect new state — a switchBranch call with the new id
    const newState = JSON.parse(localStorage.getItem("munshi_app_state") || "{}");
    if (newState.activeBranchId) {
      switchBranch(newState.activeBranchId);
    }
    setShowModal(false);
    setBranchName("");
    setRegName("Season 1");
  };

  return (
    <div className="page">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Branches — Kiln Locations</h1>
          <p className="page-subtitle">Each branch is a completely isolated workspace for a physical kiln. No data is shared between branches.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} /> New Branch
        </button>
      </div>

      <div className="alert alert-info mb-6">
        <div className="flex gap-3">
          <Building2 size={20} />
          <div>
            <strong>Physical Kiln Isolation</strong>
            <p className="text-sm mt-1">
              Each branch stores its own workers, khata, stock, and fuel records in a separate local database.
              Switching branches loads that kiln's data entirely. Use <strong>Registers</strong> to manage seasons <em>within</em> your active branch.
            </p>
          </div>
        </div>
      </div>

      <div className="section-heading">All Branches ({allBranches.length})</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
        {allBranches.map(branch => {
          const isActive = branch.id === activeBranch?.id;
          return (
            <div
              key={branch.id}
              className="card"
              style={isActive ? { borderLeft: "4px solid var(--primary)" } : {}}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <Building2 size={20} className={isActive ? "text-primary" : "text-muted"} />
                  <span className="card-title">{branch.name}</span>
                </div>
                {isActive && <span className="badge badge-success flex items-center gap-1"><CheckCircle2 size={12} /> Active</span>}
              </div>

              <div className="flex items-center gap-2 text-xs text-muted mb-1">
                <Database size={12} />
                <span>{branch.registers.length} season{branch.registers.length !== 1 ? "s" : ""}</span>
                <span>·</span>
                <span>Active: <strong>{branch.registers.find(r => r.id === branch.activeRegisterId)?.label ?? branch.activeRegisterId}</strong></span>
              </div>

              <div className="text-xs text-muted mb-4">Created {new Date(branch.createdAt).toLocaleDateString()}</div>

              {!isActive && (
                <button
                  className="btn btn-secondary btn-sm flex items-center gap-2 w-full justify-center"
                  onClick={() => switchBranch(branch.id)}
                >
                  Switch to this Branch <ArrowRight size={14} />
                </button>
              )}
              {isActive && (
                <div className="text-xs text-primary font-semibold text-center py-1">
                  ✓ Currently active — navigate normally
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="sidebar-overlay open" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="card" style={{ width: "100%", maxWidth: "420px", zIndex: 1000, margin: "1rem" }}>
            <div className="card-header"><span className="card-title">Create New Branch</span></div>
            <div className="p-2">
              <p className="text-sm text-muted mb-4">
                Creates a fresh, completely isolated workspace. Nothing is copied from other branches.
              </p>
              <div className="form-group">
                <label className="label">Branch / Kiln Name</label>
                <input
                  className="input"
                  value={branchName}
                  onChange={e => setBranchName(e.target.value)}
                  placeholder="e.g. Lahore Unit-2"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="label">First Season Name</label>
                <input
                  className="input"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  placeholder="e.g. Season 2026"
                />
              </div>
              <div className="flex gap-2 mt-6">
                <button className="btn btn-ghost flex-1" onClick={() => setShowModal(false)}>Cancel</button>
                <button
                  className="btn btn-primary flex-1"
                  onClick={handleCreate}
                  disabled={!branchName.trim()}
                >
                  Create Branch
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
