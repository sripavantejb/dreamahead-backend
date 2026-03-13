/**
 * Push a test lead to Neodove using the same URL and pushLeadSync as login/signup and hero form.
 * Run from project root: node backend/scripts/pushTestLead.js
 * Loads .env then uses backend/neodove.js (same as server).
 */
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../..", ".env") });
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const { pushLeadSync } = await import("../neodove.js");

const testLead = {
  name: "Test User",
  mobile: "9876543210",
  email: "test@dreamahead.example",
};

async function main() {
  console.log("Pushing test lead to Neodove (same URL/method as login, signup, hero form)...", testLead);
  const result = await pushLeadSync(testLead, "test-script");
  if (!result.ok) {
    console.error("Neodove error:", result.status, result.error);
    process.exit(1);
  }
  console.log("Test lead sent successfully. Status:", result.status);
}

main();
