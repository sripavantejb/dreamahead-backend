import { Router } from "express";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { getDb, normalizePhone } from "../db.js";
import { signToken, authMiddleware } from "../middleware/auth.js";
import { pushLead, pushLeadSync } from "../neodove.js";

const router = Router();

function normalizeEmail(v) {
  return String(v).trim().toLowerCase();
}

router.post("/signup", async (req, res) => {
  try {
    const db = getDb();
    const users = db.collection("users");
    const { email, phone, password, full_name } = req.body || {};
    const emailNorm = normalizeEmail(email);
    const phoneNorm = normalizePhone(phone || "");

    if (!emailNorm || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return res.status(400).json({ error: "Valid email is required" });
    }
    if (!phoneNorm || phoneNorm.length !== 10) {
      return res.status(400).json({ error: "Valid 10-digit mobile number is required" });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const doc = {
      email: emailNorm,
      phone: phoneNorm,
      passwordHash,
      full_name: (full_name || "").trim() || null,
      role: "user",
      createdAt: new Date(),
    };
    const result = await users.insertOne(doc);
    const id = result.insertedId.toString();
    const token = signToken({ id, email: emailNorm, role: "user" });
    const userPayload = {
      id,
      email: emailNorm,
      phone: phoneNorm,
      full_name: doc.full_name,
      role: "user",
      createdAt: doc.createdAt,
    };
    const name =
      (userPayload.full_name && String(userPayload.full_name).trim()) ||
      userPayload.email ||
      "Unknown";
    const neodoveResult = await pushLeadSync(
      { name, email: userPayload.email, mobile: userPayload.phone },
      "signup"
    );
    if (!neodoveResult.ok) {
      console.error("Signup Neodove push:", neodoveResult.status, neodoveResult.error);
    }
    return res.status(201).json({ token, user: userPayload });
  } catch (e) {
    console.error("Signup error:", e);
    return res.status(500).json({ error: "Sign up failed. Please try again." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const db = getDb();
    const users = db.collection("users");
    const { emailOrPhone, password } = req.body || {};
    const raw = String(emailOrPhone || "").trim();
    if (!raw || !password) {
      return res.status(400).json({ error: "Email/mobile and password are required" });
    }

    const isEmail = raw.includes("@");
    const query = isEmail
      ? { email: normalizeEmail(raw) }
      : { phone: normalizePhone(raw) };

    const user = await users.findOne(query);
    if (!user) {
      return res.status(401).json({
        error: isEmail ? "Invalid email or password." : "No account found with this mobile number. Please sign up first.",
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: "Invalid email/mobile or password." });
    }

    const id = user._id.toString();
    const token = signToken({ id, email: user.email, role: user.role || "user" });
    const userPayload = {
      id,
      email: user.email,
      phone: user.phone,
      full_name: user.full_name ?? null,
      role: user.role || "user",
      createdAt: user.createdAt,
    };
    pushLead(
      { email: userPayload.email, phone: userPayload.phone, full_name: userPayload.full_name },
      "login"
    );
    return res.json({ token, user: userPayload });
  } catch (e) {
    console.error("Login error:", e);
    return res.status(500).json({ error: "Login failed. Please try again." });
  }
});

router.get("/me", authMiddleware, async (req, res) => {
  const db = getDb();
  let id;
  try {
    id = new ObjectId(req.user.id);
  } catch (e) {
    return res.status(401).json({ error: "Invalid user" });
  }
  const user = await db.collection("users").findOne({ _id: id });
  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }
  return res.json({
    user: {
      id: user._id.toString(),
      email: user.email,
      phone: user.phone,
      full_name: user.full_name ?? null,
      role: user.role || "user",
      createdAt: user.createdAt,
    },
  });
});

export default router;
