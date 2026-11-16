import { getDatabase } from "@/lib/server/mongodb";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const configured = !!(
    process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.BLOB_STORE_ID &&
    process.env.BLOB_WEBHOOK_PUBLIC_KEY
  );
  try {
    await (await getDatabase()).command({ ping: 1 });
    return Response.json(
      { status: configured ? "ok" : "configuration-required" },
      {
        status: configured ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return Response.json(
      { status: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
