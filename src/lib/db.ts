import mongoose from "mongoose";

// One cached connection, reused across hot reloads and serverless invocations.
const cache = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };

export function db() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  cache._mongoose ??= mongoose.connect(uri).catch((error) => {
    cache._mongoose = undefined;
    throw error;
  });
  return cache._mongoose;
}
