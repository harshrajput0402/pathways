import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  hashSessionToken,
  sessionExpiry,
  SESSION_COOKIE,
} from "@/lib/auth";
import { withActor } from "@/lib/db";
import { jsonError, sameOrigin, validationError } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
// login 
export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const token = createSessionToken();
  try {
    const user = await withActor("auth", async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [parsed.data.email]);
      const result = await client.query<{
        id: string;
        full_name: string;
        email: string;
        role: "admin" | "employee";
        password_hash: string;
        must_change_password: boolean;
      }>(
        `SELECT id, full_name, email, role, password_hash, must_change_password
         FROM staff_users WHERE email = $1 AND disabled_at IS NULL LIMIT 1`,
        [parsed.data.email],
      );
      const account = result.rows[0];
      const passwordMatches = account
        ? await bcrypt.compare(parsed.data.password, account.password_hash)
        : false;
      if (!account || !passwordMatches) return null;

      await client.query(
        "INSERT INTO staff_sessions (staff_id, token_hash, expires_at) VALUES ($1, $2, $3)",
        [account.id, hashSessionToken(token), sessionExpiry()],
      );
      return {
        id: account.id,
        fullName: account.full_name,
        email: account.email,
        role: account.role,
        mustChangePassword: account.must_change_password,
      };
    });

    if (!user) return jsonError("Email or password is incorrect.", 401);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error("Staff sign-in failed.", error);
    return jsonError("Unable to sign in right now.", 500);
  }
}
