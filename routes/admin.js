import { Router } from "express";
import { getDb } from "../db.js";
import { authMiddleware, adminMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/users", async (req, res) => {
  try {
    const db = getDb();
    const users = await db
      .collection("users")
      .find({}, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    const list = users.map((u) => ({
      id: u._id.toString(),
      full_name: u.full_name ?? null,
      email: u.email ?? null,
      phone: u.phone,
      role: u.role || "user",
      created_at: u.createdAt,
    }));
    return res.json({ users: list });
  } catch (e) {
    console.error("Admin users error:", e);
    return res.status(500).json({ error: "Failed to load users" });
  }
});

const HERO_LEADS_COLLECTION = "hero_leads";

router.get("/testing", async (req, res) => {
  try {
    const db = getDb();
    const [heroLeads, usersRaw] = await Promise.all([
      db
        .collection(HERO_LEADS_COLLECTION)
        .find({})
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection("users")
        .find({}, { projection: { passwordHash: 0 } })
        .sort({ createdAt: -1 })
        .toArray(),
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
    console.error("Admin testing error:", e);
    return res.status(500).json({ error: "Failed to load testing data" });
  }
});

export default router;
