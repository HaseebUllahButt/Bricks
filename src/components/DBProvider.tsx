"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { RxDatabase } from "rxdb";
import { getDb, closeDb } from "../lib/db";
import {
  getAppState,
  getActiveDbName,
  getActiveBranch,
  getActiveRegisters,
  createBranch,
  switchBranch as libSwitchBranch,
  switchRegister as libSwitchRegister,
  createRegister as libCreateRegister,
  BranchMeta,
  RegisterMeta,
} from "../lib/branches";

// ─── Context shape ────────────────────────────────────────────────────────────

interface BranchContextType {
  db: RxDatabase;
  activeBranch: BranchMeta;
  activeRegisterId: string;
  allBranches: BranchMeta[];
  activeRegisters: RegisterMeta[];

  switchBranch: (branchId: string) => void;
  switchRegister: (registerId: string) => void;
  createRegister: (label: string, migrationPacket?: object) => void;
}

const BranchContext = createContext<BranchContextType | null>(null);

// ─── First-boot wizard ────────────────────────────────────────────────────────

function FirstBootWizard({ onDone }: { onDone: () => void }) {
  const [branchName, setBranchName] = useState("");
  const [regName, setRegName] = useState("Season 1");

  const handleCreate = () => {
    if (!branchName.trim()) return;
    createBranch(branchName.trim(), regName.trim() || "Season 1");
    onDone();
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "var(--bg)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999
    }}>
      <div className="card" style={{ width: "100%", maxWidth: "420px", margin: "1rem" }}>
        <div className="card-header">
          <span className="card-title">Welcome to Munshi</span>
        </div>
        <div className="p-2">
          <p className="text-sm text-muted mb-6">
            Let's set up your first kiln branch. Each branch is a completely isolated workspace for a physical kiln location.
          </p>
          <div className="form-group">
            <label className="label">Branch / Kiln Name</label>
            <input
              className="input"
              value={branchName}
              onChange={e => setBranchName(e.target.value)}
              placeholder="e.g. Sialkot Main Bhatta"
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
          <button
            className="btn btn-primary w-full mt-4"
            onClick={handleCreate}
            disabled={!branchName.trim()}
          >
            Create Workspace & Start
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function DBProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [db, setDb] = useState<RxDatabase | null>(null);
  const [error, setError] = useState<Error | null>(null);

  // These are derived from localStorage; we store them in state to trigger re-renders
  const [activeBranch, setActiveBranch] = useState<BranchMeta | null>(null);
  const [activeRegisterId, setActiveRegisterId] = useState<string>("");
  const [allBranches, setAllBranches] = useState<BranchMeta[]>([]);
  const [activeRegisters, setActiveRegisters] = useState<RegisterMeta[]>([]);

  const loadedDb = useRef<string>(""); // track which db is currently open

  // Sync state from localStorage
  const syncFromStorage = useCallback(() => {
    const branch = getActiveBranch();
    const state = getAppState();
    setActiveBranch(branch);
    setAllBranches(state.branches);
    setActiveRegisters(branch ? branch.registers : []);
    setActiveRegisterId(branch ? branch.activeRegisterId : "");
    return branch;
  }, []);

  // First mount — read localStorage
  useEffect(() => {
    syncFromStorage();
    setMounted(true);
  }, [syncFromStorage]);

  // Load DB - closes the previous one first to release Dexie locks
  const loadDB = useCallback(async (dbName: string) => {
    if (!dbName) return;
    // Close the previously active database to release its Dexie collection locks
    const prev = loadedDb.current;
    if (prev && prev !== dbName) {
      await closeDb(prev);
    }
    loadedDb.current = dbName;
    setDb(null);
    setError(null);
    try {
      const database = await getDb(dbName);

      // Handle migration packet (roll-forward data)
      if (typeof window !== "undefined") {
        const packetJson = localStorage.getItem(`setup_${dbName}`);
        if (packetJson) {
          const p = JSON.parse(packetJson);
          for (const w of p.workers) {
            try { await database.workers.insert(w); } catch {}
          }
          await database.production.insert({
            id: `orig_inv_${Date.now()}`,
            date: p.date, process: "Opening_Balance",
            quantityKacha: p.inventory.kacha, quantityAwwal: p.inventory.awwal,
            quantityDoyum: p.inventory.doyum, quantitySoyum: p.inventory.soyum,
            quantityKhenger: p.inventory.khenger, quantityTota: p.inventory.tota,
            timestamp: new Date().toISOString()
          });
          for (const ft of ["Coal", "Diesel", "Petrol"] as const) {
            if (p.fuel[ft] > 0) {
              await database.fuel.insert({
                id: `orig_fuel_${ft}_${Date.now()}`,
                date: p.date, entryType: "Opening_Balance",
                fuelType: ft, unit: ft === "Coal" ? "Tons" : "Liters",
                quantity: p.fuel[ft], timestamp: new Date().toISOString()
              });
            }
          }
          for (const [wid, bal] of Object.entries(p.workerBalances)) {
            if (bal !== 0) {
              await database.transactions.insert({
                id: `orig_bal_${wid}_${Date.now()}`,
                workerId: wid, date: p.date, type: "Opening_Balance",
                amount: bal, notes: "Rolled forward", timestamp: new Date().toISOString()
              });
            }
          }
          localStorage.removeItem(`setup_${dbName}`);
        }
      }

      setDb(database);
    } catch (err) {
      console.error("Database load failed:", err);
      loadedDb.current = ""; // allow retry
      setError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  useEffect(() => {
    if (mounted && activeRegisterId) {
      loadDB(activeRegisterId);
    }
  }, [mounted, activeRegisterId, loadDB]);

  // ── Actions ──────────────────────────────────────────────────────────────

  const switchBranch = (branchId: string) => {
    libSwitchBranch(branchId);
    loadedDb.current = ""; // force reload
    const branch = syncFromStorage();
    if (branch) loadDB(branch.activeRegisterId);
  };

  const switchRegister = (registerId: string) => {
    libSwitchRegister(registerId);
    loadedDb.current = ""; // force reload
    syncFromStorage();
    loadDB(registerId);
  };

  const createRegister = (label: string, migrationPacket?: object) => {
    const reg = libCreateRegister(label, migrationPacket);
    loadedDb.current = ""; // force reload
    syncFromStorage();
    loadDB(reg.id);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (!mounted) return null;

  // First boot — no branches at all
  if (allBranches.length === 0) {
    return (
      <FirstBootWizard onDone={() => {
        loadedDb.current = "";
        syncFromStorage();
      }} />
    );
  }

  if (error) {
    return (
      <div style={{ padding: "2rem" }}>
        <h2 style={{ color: "var(--danger)" }}>Fatal Error: Could not load database.</h2>
        <p style={{ fontSize: "0.85rem", opacity: 0.7 }}>{error.message}</p>
        <button className="btn btn-primary mt-4" onClick={() => { loadedDb.current = ""; setError(null); loadDB(activeRegisterId); }}>
          Retry
        </button>
      </div>
    );
  }

  if (!db || !activeBranch) {
    return (
      <div style={{ padding: "2rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh" }}>
        <div className="stat-label mb-2">Loading workspace...</div>
        <div className="font-bold">{activeBranch?.name}</div>
      </div>
    );
  }

  return (
    <BranchContext.Provider value={{
      db,
      activeBranch,
      activeRegisterId,
      allBranches,
      activeRegisters,
      switchBranch,
      switchRegister,
      createRegister,
    }}>
      {children}
    </BranchContext.Provider>
  );
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useDb(): RxDatabase {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useDb must be used within DBProvider");
  return ctx.db;
}

/** 
 * @deprecated use useBranches() instead.
 * Kept for backward compatibility across all existing pages.
 */
export function useRegisters() {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useRegisters must be used within DBProvider");
  return {
    registerName: ctx.activeRegisterId,
    switchRegister: ctx.switchRegister,
  };
}

export function useBranches() {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useBranches must be used within DBProvider");
  return ctx;
}
