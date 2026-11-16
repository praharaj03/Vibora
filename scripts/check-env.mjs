import fs from "node:fs";
const required = [
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "MONGODB_URI",
  "MONGODB_DB_NAME",
];
const missing = required.filter((k) => !process.env[k]);
if (!process.env.BLOB_STORE_ID)
  missing.push("BLOB_STORE_ID (connect a public Blob store)");
if (!process.env.BLOB_WEBHOOK_PUBLIC_KEY)
  missing.push("BLOB_WEBHOOK_PUBLIC_KEY (pull the store environment)");
if (!process.env.VERCEL_OIDC_TOKEN)
  missing.push("VERCEL_OIDC_TOKEN (refresh using vercel env pull)");
if (missing.length) {
  console.error("Missing configuration: " + missing.join(", "));
  process.exitCode = 1;
} else {
  console.log("Clerk, MongoDB, and OIDC media configuration present.");
  if (process.env.CLERK_SECRET_KEY.startsWith("sk_test_"))
    console.log(
      "Clerk test instance configured. Use matching live keys for a public production launch."
    );
}
if (!fs.existsSync(".vercel/project.json"))
  console.log("Link a Vercel project before deploying.");
