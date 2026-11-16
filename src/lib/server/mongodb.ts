import "server-only";

import { MongoClient } from "mongodb";

const shared = globalThis as typeof globalThis & {
  viboraMongo?: Promise<MongoClient>;
};

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MongoDB is not configured");

  if (!shared.viboraMongo) {
    const client = new MongoClient(uri, {
      appName: "Vibora",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    shared.viboraMongo = client.connect().catch(async (error: unknown) => {
      shared.viboraMongo = undefined;
      await client.close();
      throw error;
    });
  }

  const client = await shared.viboraMongo;
  return client.db(process.env.MONGODB_DB_NAME || "vibora");
}
