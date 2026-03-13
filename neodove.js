/**
 * Single NeoDove integration: same URL and payload for login, signup, hero form, and test script.
 * Endpoint from NeoDove Custom Integration (DreamAhead Main Website).
 * - pushLead(): fire-and-forget (auth after login/signup).
 * - pushLeadSync(): used by POST /api/leads (hero form) and pushTestLead.js.
 */
const DEFAULT_NEODOVE_LEADS_URL =
  "https://5b98d065-607b-4b08-9bc1-e7109b8f6409.neodove.com/integration/custom/cb7ff716-ccce-43f2-8610-46ddadc6b709/leads";
const NEODOVE_LEADS_URL = (process.env.NEODOVE_LEADS_URL || DEFAULT_NEODOVE_LEADS_URL || "").trim();

/**
 * @param {{ email: string; phone: string; full_name?: string | null }} user
 * @param {string} source - e.g. "login" or "signup"
 */
export function pushLead(user, source) {
  if (!NEODOVE_LEADS_URL) return;

  const name =
    (user.full_name && String(user.full_name).trim()) ||
    (user.email && String(user.email).trim()) ||
    "Unknown";
  const digits = String(user.phone || "").replace(/\D/g, "");
  const mobile = digits ? parseInt(digits, 10) : 0;
  const body = {
    name,
    mobile,
    email: user.email || "",
    detail: "DreamAhead Main Website",
    detail2: source,
  };

  fetch(NEODOVE_LEADS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch((err) => {
    console.error("Neodove pushLead error:", err.message);
  });
}

/**
 * Push lead to Neodove and return a Promise (for API use).
 * @param {{ name: string; email?: string; mobile: string | number; occupation?: string }} data
 * @param {string} [source] - e.g. "website-form" or "hero-form"
 * @returns {Promise<{ ok: boolean; status: number; error?: string }>}
 */
export async function pushLeadSync(data, source = "website-form") {
  try {
    if (!NEODOVE_LEADS_URL) {
      return { ok: false, status: 503, error: "Neodove integration not configured" };
    }
    const name = (data && data.name && String(data.name).trim()) || "Unknown";
    const digits = String(data?.mobile ?? "").replace(/\D/g, "");
    const mobile = digits.length >= 10 ? parseInt(digits.slice(-10), 10) : 0;
    const occupation = (data?.occupation && String(data.occupation).trim()) || "";
    const detail2 = occupation ? `${source}|${occupation}` : source;
    const body = {
      name,
      mobile,
      email: (data?.email && String(data.email).trim()) || "",
      detail: "DreamAhead Main Website",
      detail2,
    };
    const res = await fetch(NEODOVE_LEADS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, status: res.status, error: text || res.statusText };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    const msg = err?.message || String(err);
    console.error("Neodove pushLeadSync error:", msg);
    return { ok: false, status: 0, error: msg };
  }
}
