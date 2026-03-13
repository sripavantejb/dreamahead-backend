import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env (local dev), then backend/.env so deploy env can override
dotenv.config({ path: path.join(__dirname, "..", ".env") });
dotenv.config({ path: path.join(__dirname, ".env") });

import express from "express";
import cors from "cors";
import { connectDb } from "./db.js";
import { ensureAdmin } from "./ensureAdmin.js";
import { getDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import leadsRoutes from "./routes/leads.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HERO_LEADS_COLLECTION = "hero_leads";

// When deployed separately, set CORS_ORIGIN to your frontend URL (e.g. https://yourapp.com)
const corsOrigin = process.env.CORS_ORIGIN;
const corsOptions = {
  origin: corsOrigin ? corsOrigin.split(",").map((o) => o.trim()) : true,
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/leads", leadsRoutes);

// Public testing data – no auth/JWT (used by /testing page)
const testingHandler = async (req, res) => {
  try {
    const db = getDb();
    if (!db) {
      return res.status(503).json({ error: "Database not connected", heroLeads: [], users: [] });
    }
    const [heroLeads, usersRaw] = await Promise.all([
      db.collection(HERO_LEADS_COLLECTION).find({}).sort({ createdAt: -1 }).toArray(),
      db.collection("users").find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 }).toArray(),
    ]);
    const heroLeadsList = heroLeads.map((h) => ({
      id: h._id.toString(),
      name: h.name ?? "",
      email: h.email ?? "",
      mobile: h.mobile ?? "",
      source: h.source ?? "hero-form",
      createdAt: h.createdAt,
    }));
    const usersList = usersRaw.map((u) => ({
      id: u._id.toString(),
      full_name: u.full_name ?? null,
      email: u.email ?? null,
      phone: u.phone,
      role: u.role || "user",
      created_at: u.createdAt,
    }));
    return res.json({ heroLeads: heroLeadsList, users: usersList });
  } catch (e) {
    console.error("Testing route error:", e);
    return res.status(500).json({ error: "Failed to load testing data" });
  }
};

app.get("/api/testing", testingHandler);
app.get("/testing", testingHandler);

app.get("/api/health", (req, res) => res.json({ ok: true }));

// Log Neodove config at startup so you can confirm leads will be pushed
const neodoveUrl = process.env.NEODOVE_LEADS_URL || "";
if (!neodoveUrl) {
  console.warn("NEODOVE_LEADS_URL is not set — lead form submissions will not be sent to NeoDove. Set it in .env to enable.");
}

async function start() {
  await connectDb();
  await ensureAdmin();
  app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT} (CORS origin: ${corsOrigin || "any"})`)
);
}

start().catch((e) => {
  console.error("Failed to start server:", e);
  process.exit(1);
});
