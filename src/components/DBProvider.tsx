"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { RxDatabase } from "rxdb";
import { getDb } from "../lib/db";

const DBContext = createContext<RxDatabase | null>(null);

export function DBProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<RxDatabase | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;
    const initDB = async () => {
      try {
        const database = await getDb();
        if (mounted) {
          setDb(database);
        }
      } catch (err) {
        console.error("Database initialization failed:", err);
        if (mounted) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };
    initDB();

    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return <div style={{ padding: "2rem", color: "var(--destructive)" }}>Fatal Error: Could not load local database.</div>;
  }

  if (!db) {
    return <div style={{ padding: "2rem", display: "flex", justifyContent: "center" }}>Loading Local Database...</div>;
  }

  return <DBContext.Provider value={db}>{children}</DBContext.Provider>;
}

export function useDb() {
  const context = useContext(DBContext);
  if (!context) {
    throw new Error("useDb must be used within a DBProvider");
  }
  return context;
}
