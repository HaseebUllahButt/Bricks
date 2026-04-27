/**
 * Branch & Register management.
 *
 * HIERARCHY: Branch (physical kiln) → Registers (seasons within that kiln)
 *
 * A Branch has its own list of Registers. When you switch branches,
 * you load the branch's active register (a completely separate RxDB instance).
 * Branches never share or see each other's registers.
 */

export interface RegisterMeta {
  id: string;       // RxDB database name — this IS the database
  label: string;
  createdAt: string;
}

export interface BranchMeta {
  id: string;
  name: string;
  createdAt: string;
  activeRegisterId: string;          // which register is currently loaded
  registers: RegisterMeta[];
}

export interface AppState {
  activeBranchId: string | null;
  branches: BranchMeta[];
}

const STORAGE_KEY = "munshi_app_state";

// ─── Read / Write ────────────────────────────────────────────────────────────

function readState(): AppState {
  if (typeof window === "undefined") return { activeBranchId: null, branches: [] };
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { activeBranchId: null, branches: [] };
  try {
    return JSON.parse(raw) as AppState;
  } catch {
    return { activeBranchId: null, branches: [] };
  }
}

function writeState(state: AppState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function getAppState(): AppState {
  return readState();
}

/** Returns null if no branches exist yet (first-boot). */
export function getActiveBranch(): BranchMeta | null {
  const state = readState();
  if (!state.activeBranchId) return null;
  return state.branches.find(b => b.id === state.activeBranchId) ?? null;
}

/** Returns the RxDB database name for the currently active context. */
export function getActiveDbName(): string {
  const branch = getActiveBranch();
  if (!branch) return "munshidb"; // fallback; will be replaced at first boot
  return branch.activeRegisterId;
}

/** Returns only the registers belonging to the currently active branch. */
export function getActiveRegisters(): RegisterMeta[] {
  const branch = getActiveBranch();
  if (!branch) return [];
  return branch.registers;
}

/**
 * Creates a brand-new Branch with one default Register.
 * Switches the app to this branch automatically.
 */
export function createBranch(branchName: string, firstRegisterLabel: string): BranchMeta {
  const state = readState();
  const now = new Date().toISOString();
  const branchId = `branch_${Date.now()}`;
  const regId = `${branchId}_reg_${Date.now()}`;

  const firstReg: RegisterMeta = { id: regId, label: firstRegisterLabel, createdAt: now };
  const newBranch: BranchMeta = {
    id: branchId,
    name: branchName,
    createdAt: now,
    activeRegisterId: regId,
    registers: [firstReg],
  };

  state.branches.push(newBranch);
  state.activeBranchId = branchId;
  writeState(state);
  return newBranch;
}

/** Switch the entire app to a different branch (loads that branch's active register). */
export function switchBranch(branchId: string): void {
  const state = readState();
  if (!state.branches.find(b => b.id === branchId)) return;
  state.activeBranchId = branchId;
  writeState(state);
}

/**
 * Creates a new Register (season) inside the CURRENT active branch only.
 * Optionally stores a migration packet for roll-forward logic (handled by DBProvider).
 */
export function createRegister(label: string, migrationPacket?: object): RegisterMeta {
  const state = readState();
  const branch = state.branches.find(b => b.id === state.activeBranchId);
  if (!branch) throw new Error("No active branch");

  const now = new Date().toISOString();
  const regId = `${branch.id}_reg_${Date.now()}`;
  const reg: RegisterMeta = { id: regId, label, createdAt: now };

  branch.registers.push(reg);
  branch.activeRegisterId = regId;
  writeState(state);

  if (migrationPacket && typeof window !== "undefined") {
    localStorage.setItem(`setup_${regId}`, JSON.stringify(migrationPacket));
  }

  return reg;
}

/** Switch to a different register inside the current branch only. */
export function switchRegister(registerId: string): void {
  const state = readState();
  const branch = state.branches.find(b => b.id === state.activeBranchId);
  if (!branch) return;
  if (!branch.registers.find(r => r.id === registerId)) return; // must belong to this branch
  branch.activeRegisterId = registerId;
  writeState(state);
}
