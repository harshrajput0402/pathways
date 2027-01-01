import { NextResponse } from "next/server";
import { z } from "zod";
import { withActor } from "@/lib/db";
import { jsonError, sameOrigin } from "@/lib/http";

// app/api/track/route.js
export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const parsed = z.object({ id: z.string().trim().uuid() }).safeParse(body);
  if (!parsed.success) return jsonError("Enter a valid reference ID.", 400);

  try {
    const status = await withActor("tracking", async (client) => {
      await client.query("SELECT set_config('app.tracking_id', $1, true)", [parsed.data.id]);
      const result = await client.query<{ status: string }>("SELECT status FROM requests WHERE id = $1", [parsed.data.id]);
      return result.rows[0]?.status;
    });
    if (!status) return jsonError("Request not found. Check your reference ID.", 404);
    return NextResponse.json({ status }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not check request status.", error);
    return jsonError("Unable to check request status.", 500);
  }
}
