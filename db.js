import { MongoClient } from "mongodb";

let client;
let db;

export async function connectDb() {
  if (db) return db;
  const uri = process.env.MONGODB_URI || "";
  if (!uri || !uri.startsWith("mongodb")) {
    throw new Error("MONGODB_URI must be set in .env (e.g. mongodb+srv://...)");
  }
  client = new MongoClient(uri);
  await client.connect();
  db = client.db();
  return db;
}

export function getDb() {
  return db;
}

export function normalizePhone(value) {
  const digits = String(value).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 10) return digits;
  return digits;
}
