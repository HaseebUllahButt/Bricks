/**
 * Helper to manage the list of available registers in localStorage.
 * Since each register is a separate RxDB database, we need a global index.
 */

const REGISTERS_KEY = "munshi_registers_list";

export interface RegisterMetadata {
  id: string; // The database name
  label: string; // The display name
  createdAt: string;
}

export const getRegistersList = (): RegisterMetadata[] => {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(REGISTERS_KEY);
  if (!stored) {
    // Initialize with default
    const initial = [{ id: "munshidb", label: "Default Register", createdAt: new Date().toISOString() }];
    localStorage.setItem(REGISTERS_KEY, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(stored);
};

export const addRegisterToList = (id: string, label: string) => {
  const list = getRegistersList();
  if (list.some(r => r.id === id)) return;
  list.push({ id, label, createdAt: new Date().toISOString() });
  localStorage.setItem(REGISTERS_KEY, JSON.stringify(list));
};

export const removeFromRegistersList = (id: string) => {
  const list = getRegistersList().filter(r => r.id !== id);
  localStorage.setItem(REGISTERS_KEY, JSON.stringify(list));
};
