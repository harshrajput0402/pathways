import { NextResponse } from "next/server";
import { hashSessionToken, SESSION_COOKIE } from "@/lib/auth";
import { clearSessionCookie } from "@/lib/auth-api";
import { withActor } from "@/lib/db";
import { jsonError, sameOrigin } from "@/lib/http";
import { cookies } from "next/headers";

// logout here 
export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await withActor("session", async (client) => {
        await client.query("DELETE FROM staff_sessions WHERE token_hash = $1", [hashSessionToken(token)]);
      });
    } catch (error) {
      console.error("Could not revoke staff session.", error);
      return jsonError("Unable to sign out right now.", 500);
    }
  }
  const response = NextResponse.json({ success: true });
  clearSessionCookie(response);
  return response;
}
