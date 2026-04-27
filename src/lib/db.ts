import { createRxDatabase, addRxPlugin, RxDatabase } from "rxdb";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { RxDBMigrationPlugin } from "rxdb/plugins/migration-schema";
import {
  workerSchema,
  attendanceSchema,
  transactionSchema,
  productionSchema,
  salesSchema,
  fuelSchema,
  settingsSchema
} from "./schemas";

addRxPlugin(RxDBMigrationPlugin);

/**
 * Two-stage cache:
 * - `creating`  holds in-flight Promises so parallel calls share one creation.
 * - `ready`     holds fully initialised, healthy RxDatabase instances.
 *
 * These are module-level (not globalThis) so they are reset on every
 * hard page reload / server HMR re-evaluation — avoiding stale handles.
 */
const creating = new Map<string, Promise<RxDatabase>>();
const ready    = new Map<string, RxDatabase>();

const buildDb = async (name: string): Promise<RxDatabase> => {
  console.log(`[DB] Creating database: ${name}`);

  const db = await createRxDatabase({
    name,
    storage: getRxStorageDexie(),
  });

  await db.addCollections({
    workers: {
      schema: workerSchema,
      migrationStrategies: {
        0: (d: any) => d,
        1: (d: any) => d,
        2: (d: any) => d,
      },
    },
    attendance: {
      schema: attendanceSchema,
      migrationStrategies: {
        0: (d: any) => d,
        1: (d: any) => d,
      },
    },
    transactions: {
      schema: transactionSchema,
      migrationStrategies: {
        0: (d: any) => d,
        1: (d: any) => d,
        2: (d: any) => d,
        3: (d: any) => d,
      },
    },
    production: {
      schema: productionSchema,
      migrationStrategies: {
        0: (d: any) => d,
        1: (d: any) => d,
        2: (d: any) => d,
        3: (d: any) => d,
      },
    },
    sales: {
      schema: salesSchema,
      migrationStrategies: {
        0: (d: any) => d,
        1: (d: any) => d,
        2: (d: any) => d,
      },
    },
    fuel: {
      schema: fuelSchema,
      migrationStrategies: {
        0: (d: any) => d,
        1: (d: any) => d,
        2: (d: any) => d,
      },
    },
    settings: {
      schema: settingsSchema,
    },
  });

  console.log(`[DB] Ready: ${name}`);
  return db;
};

/**
 * Returns a healthy RxDatabase instance for the given name.
 * - Returns immediately if the db is already initialised and alive.
 * - Shares the in-flight promise when two callers request the same db simultaneously.
 * - Clears both caches on failure so a Retry attempt starts fresh.
 */
export const getDb = (name = "munshidb"): Promise<RxDatabase> => {
  // Return live cached instance instantly (no re-init needed).
  const existing = ready.get(name);
  if (existing && !existing.destroyed) {
    return Promise.resolve(existing);
  }

  // Stale / destroyed → evict and rebuild.
  if (existing?.destroyed) {
    ready.delete(name);
    creating.delete(name);
  }

  // Already being created — share the same promise.
  if (creating.has(name)) {
    return creating.get(name)!;
  }

  // Start fresh creation.
  const promise = buildDb(name)
    .then(db => {
      ready.set(name, db);
      creating.delete(name);
      return db;
    })
    .catch(err => {
      creating.delete(name);
      ready.delete(name);
      throw err;
    });

  creating.set(name, promise);
  return promise;
};

/**
 * Gracefully destroys an open database and evicts it from both caches.
 * Call this before switching to a different database so Dexie locks are released.
 */
export const closeDb = async (name: string): Promise<void> => {
  creating.delete(name);
  const db = ready.get(name);
  ready.delete(name);
  if (db && !db.destroyed) {
    try {
      await (db as any).destroy();
      console.log(`[DB] Closed: ${name}`);
    } catch {
      // ignore destroy errors
    }
  }
};

// eslint-disable-next-line @typescript-eslint/no-empty-function
export const resetDbConnection = () => {};
