import { MongoClient } from "mongodb";

let clientPromise: Promise<MongoClient> | null = null;

export async function getMongoClient() {
  if (clientPromise) {
    return clientPromise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing.");
  }

  const client = new MongoClient(uri);
  clientPromise = client.connect();
  return clientPromise;
}

export function getMongoDbName() {
  return process.env.MONGODB_DB_NAME || "resume_checker";
}
