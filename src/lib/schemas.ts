import { RxJsonSchema } from "rxdb";

export const workerSchema: RxJsonSchema<any> = {
  title: "worker schema",
  version: 2,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    name: { type: "string" },
    role: { type: "string", enum: ["Pathera", "Bharai", "Jalai", "Nikasi", "Driver", "Other"] },
    toli: { type: "string" },
    peshgiBalance: { type: "number", default: 0 },
    active: { type: "boolean", default: true },
    dailyWage: { type: "number", default: 0 },
    moldingRate: { type: "number", default: 0 }, // Rate per 1000 bricks
    createdAt: { type: "string", format: "date-time" },
    leftAt: { type: "string", format: "date-time" }, // When the worker departed
    leftReason: { type: "string" },
  },
  required: ["id", "name", "role", "active", "createdAt"],
};

export const attendanceSchema: RxJsonSchema<any> = {
  title: "attendance schema",
  version: 1,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    workerId: { type: "string" },
    date: { type: "string", format: "date" },
    status: { type: "string", enum: ["Present", "Half-day", "Absent"] },
    kharchi: { type: "number", default: 0 }, // Daily allowance given
    timestamp: { type: "string", format: "date-time" },
  },
  required: ["id", "workerId", "date", "status", "timestamp"],
  indexes: ["date", "workerId"]
};

export const transactionSchema: RxJsonSchema<any> = {
  title: "transaction schema (khata)",
  version: 3,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    workerId: { type: "string" },
    date: { type: "string", format: "date" },
    type: { type: "string", enum: ["Peshgi_Given", "Kharchi_Given", "Earnings_Added", "Settlement", "Opening_Balance"] },
    amount: { type: "number" }, // Positive indicates debt given to worker, Negative indicates earnings reducing debt
    notes: { type: "string" },
    timestamp: { type: "string", format: "date-time" },
    voided: { type: "boolean", default: false },
    voidedAt: { type: "string", format: "date-time" },
    voidReason: { type: "string" },
    correctedBy: { type: "string" },
  },
  required: ["id", "workerId", "date", "type", "amount", "timestamp"],
  indexes: ["workerId", "date"]
};

export const productionSchema: RxJsonSchema<any> = {
  title: "production schema",
  version: 3,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    date: { type: "string", format: "date" },
    process: { type: "string", enum: ["Pathair", "Bharai", "Nikasi", "Kharaba", "Opening_Balance"] },
    workerId: { type: "string" }, // Worker or Toli ID
    chamberId: { type: "string" }, // Relevant for Bharai/Nikasi
    quantityKacha: { type: "number", default: 0 },
    quantityKharaba: { type: "number", default: 0 },
    quantityAwwal: { type: "number", default: 0 },
    quantityDoyum: { type: "number", default: 0 },
    quantitySoyum: { type: "number", default: 0 },
    quantityKhenger: { type: "number", default: 0 },
    quantityTota: { type: "number", default: 0 },
    earningsGenerated: { type: "number", default: 0 },
    timestamp: { type: "string", format: "date-time" },
    voided: { type: "boolean", default: false },
    voidedAt: { type: "string", format: "date-time" },
    voidReason: { type: "string" },
    correctedBy: { type: "string" },
  },
  required: ["id", "date", "process", "timestamp"],
  indexes: ["date", "process"]
};

export const salesSchema: RxJsonSchema<any> = {
  title: "sales schema (khori)",
  version: 2,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    date: { type: "string", format: "date" },
    customerName: { type: "string" },
    vehicleNumber: { type: "string" },
    grade: { type: "string", enum: ["Awwal", "Doyum", "Soyum", "Khenger"] },
    quantity: { type: "number" },
    rate: { type: "number" },
    totalAmount: { type: "number" },
    timestamp: { type: "string", format: "date-time" },
    voided: { type: "boolean", default: false },
    voidedAt: { type: "string", format: "date-time" },
    voidReason: { type: "string" },
    correctedBy: { type: "string" },
  },
  required: ["id", "date", "grade", "quantity", "rate", "totalAmount", "timestamp"],
};

// Fuel types: Coal (tons, decimal ok), Diesel/Petrol (liters)
export const fuelSchema: RxJsonSchema<any> = {
  title: "fuel schema",
  version: 2,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    date: { type: "string", format: "date" },
    entryType: { type: "string", enum: ["Purchase", "Consumption", "Opening_Balance"] },
    fuelType: { type: "string", enum: ["Coal", "Diesel", "Petrol"] },
    unit: { type: "string", enum: ["Tons", "Liters"] },
    quantity: { type: "number" }, // decimal allowed
    costPerUnit: { type: "number", default: 0 },
    totalCost: { type: "number", default: 0 },
    // For consumption: which machinery or gher it was used in
    usedFor: { type: "string" }, // e.g. "Gher 5", "Tractor-01", "Generator"
    notes: { type: "string" },
    timestamp: { type: "string", format: "date-time" },
    voided: { type: "boolean", default: false },
    voidedAt: { type: "string", format: "date-time" },
    voidReason: { type: "string" },
    correctedBy: { type: "string" },
  },
  required: ["id", "date", "entryType", "fuelType", "unit", "quantity", "timestamp"],
  indexes: ["date", "fuelType"],
};

export const settingsSchema: RxJsonSchema<any> = {
  title: "settings schema",
  version: 0,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 }, // e.g. "weather_location"
    value: { type: "object" },
    timestamp: { type: "string", format: "date-time" },
  },
  required: ["id", "value", "timestamp"],
};
