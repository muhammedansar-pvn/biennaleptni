import "server-only";
import mongoose from "mongoose";
import { Counter, RateLimit, Registration, Setting } from "./models";

// Reused between requests handled by the same serverless instance.
const cache = globalThis as unknown as { db?: Promise<void> };

export function connectDb() {
  cache.db ??= connect().catch((error) => {
    cache.db = undefined; // let the next request retry
    throw error;
  });
  return cache.db;
}

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  // After a failed attempt, or a changed address in development, start clean.
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
  // Wait for the unique indexes: duplicate protection depends on them.
  await Promise.all([Registration, Counter, Setting, RateLimit].map((m) => m.init()));
}

export async function isRegistrationOpen() {
  await connectDb();
  const setting = await Setting.findById("settings").lean();
  return setting?.registrationOpen ?? true;
}
