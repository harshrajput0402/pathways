import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth-api";
import { withStaff } from "@/lib/db";
import { jsonError, sameOrigin } from "@/lib/http";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const auth = await requireStaff();
  if (auth.response) return auth.response;
  if (auth.staff.role !== "admin") return jsonError("Administrator access is required.", 403);
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) return jsonError("Invalid staff ID.", 400);
  if (id === auth.staff.id) return jsonError("Ask another administrator to reset your password.", 400);

  try {
    const temporaryPassword = randomBytes(18).toString("base64url");
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const updated = await withStaff(auth.staff, async (client) => {
      const account = await client.query<{ email: string }>(
        "SELECT email FROM staff_users WHERE id = $1 AND disabled_at IS NULL", [id],
      );
      if (!account.rows[0]) return false;
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [account.rows[0].email]);
      const result = await client.query(
        `UPDATE staff_users SET password_hash = $2, must_change_password = true, updated_at = now()
         WHERE id = $1 AND disabled_at IS NULL`, [id, passwordHash],
      );
      if (result.rowCount !== 1) return false;
      await client.query("DELETE FROM staff_sessions WHERE staff_id = $1", [id]);
      return true;
    });
    if (!updated) return jsonError("Active staff account not found.", 404);
    return NextResponse.json({ temporaryPassword }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not reset staff password.", error);
    return jsonError("Unable to reset the password.", 500);
  }
}
