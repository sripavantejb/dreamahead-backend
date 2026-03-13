import bcrypt from "bcryptjs";
import { getDb } from "./db.js";

export async function ensureAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.warn("ADMIN_EMAIL and ADMIN_PASSWORD not set; no admin user will be created.");
    return;
  }
  const db = getDb();
  const users = db.collection("users");
  const existing = await users.findOne({ role: "admin" });
  if (existing) return;
  const emailNorm = adminEmail.trim().toLowerCase();
  const existingEmail = await users.findOne({ email: emailNorm });
  if (existingEmail) {
    await users.updateOne({ _id: existingEmail._id }, { $set: { role: "admin" } });
    console.log("Existing user promoted to admin:", emailNorm);
    return;
  }
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await users.insertOne({
    email: emailNorm,
    phone: "0000000000",
    passwordHash,
    full_name: "Admin",
    role: "admin",
    createdAt: new Date(),
  });
  console.log("Admin user created for:", emailNorm);
}
