import { Router } from "express";
import { getDb } from "../db.js";
import { pushLeadSync } from "../neodove.js";

const router = Router();
const HERO_LEADS_COLLECTION = "hero_leads";

function normalizeEmail(v) {
  return String(v).trim().toLowerCase();
}

function normalizeMobile(v) {
  const digits = String(v).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits;
}

router.post("/", async (req, res) => {
  try {
    const { name, email, mobile, occupation } = req.body || {};
    const nameTrim = name != null ? String(name).trim() : "";
    const emailRaw = email != null ? String(email).trim() : "";
    const emailNorm = emailRaw ? normalizeEmail(emailRaw) : "";
    const mobileNorm = normalizeMobile(String(mobile ?? ""));
    const occupationTrim = occupation != null ? String(occupation).trim().slice(0, 100) : "";

    if (!nameTrim || nameTrim.length < 2) {
      return res.status(400).json({ error: "Please enter your name (at least 2 characters)." });
    }
    if (emailNorm && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!mobileNorm || mobileNorm.length !== 10) {
      return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
    }

    const source = emailNorm ? "website-form" : "hero-form";
    const leadDoc = {
      name: nameTrim,
      email: emailNorm || undefined,
      mobile: mobileNorm,
      occupation: occupationTrim || undefined,
      source,
      createdAt: new Date(),
    };

    const db = getDb();
    if (db) {
      await db.collection(HERO_LEADS_COLLECTION).insertOne(leadDoc);
    }

    const result = await pushLeadSync(
      { name: nameTrim, email: emailNorm || undefined, mobile: mobileNorm, occupation: occupationTrim || undefined },
      source
    );

    if (!result.ok) {
      const status = result.status >= 400 ? result.status : 502;
      const message = result.error || "Failed to submit. Please try again later.";
      console.error("Leads/Neodove error:", result.status, message);
      return res.status(status).json({ error: message });
    }

    return res.status(200).json({ success: true, message: "Thank you! We'll be in touch soon." });
  } catch (e) {
    const message = e?.message || "Something went wrong. Please try again.";
    console.error("Lead submit error:", e);
    return res.status(500).json({ error: message });
  }
});

export default router;
