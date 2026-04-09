import { createRxDatabase, addRxPlugin, RxDatabase } from "rxdb";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { RxDBMigrationPlugin } from "rxdb/plugins/migration-schema";
import { 
  workerSchema, 
  attendanceSchema, 
  transactionSchema, 
  productionSchema, 
  salesSchema,
  fuelSchema
} from "./schemas";

// Add plugins
addRxPlugin(RxDBMigrationPlugin);

let dbPromise: Promise<RxDatabase> | null = null;

const createDB = async () => {
  console.log("Initializing database...");
  const db = await createRxDatabase({
    name: 'munshidb',
    storage: getRxStorageDexie()
  });

  await db.addCollections({
    workers: { 
      schema: workerSchema,
      migrationStrategies: {
        1: (oldDoc: any) => oldDoc
      }
    },
    attendance: { 
      schema: attendanceSchema,
      migrationStrategies: {
        1: (oldDoc: any) => oldDoc
      }
    },
    transactions: { 
      schema: transactionSchema,
      migrationStrategies: {
        1: (oldDoc: any) => oldDoc
      }
    },
    production: { 
      schema: productionSchema,
      migrationStrategies: {
        1: (oldDoc: any) => oldDoc
      }
    },
    sales: { 
      schema: salesSchema,
      migrationStrategies: {
        1: (oldDoc: any) => oldDoc
      }
    },
    fuel: {
      schema: fuelSchema,
      // version 0, no migration needed yet
    },
  });

  return db;
};

export const getDb = () => {
  if (!dbPromise) {
    dbPromise = createDB();
  }
  return dbPromise;
};
