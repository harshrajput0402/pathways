import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { withActor, withStaff } from "@/lib/db";
import { jsonError, sameOrigin, validationError } from "@/lib/http";
import { changePasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const staff = await getStaffSession();
  if (!staff) return jsonError("Please sign in to continue.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const account = await withActor("auth", async (client) => {
      const result = await client.query<{ password_hash: string }>(
        "SELECT password_hash FROM staff_users WHERE id = $1 AND disabled_at IS NULL",
        [staff.id],
      );
      return result.rows[0] ?? null;
    });
    if (!account || !(await bcrypt.compare(parsed.data.currentPassword, account.password_hash))) {
      return jsonError("Current password is incorrect.", 400);
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    const updated = await withStaff(staff, async (client) => {
      const result = await client.query(
        `UPDATE staff_users SET password_hash = $2, must_change_password = false, updated_at = now()
         WHERE id = $1 AND password_hash = $3 AND disabled_at IS NULL`,
        [staff.id, passwordHash, account.password_hash],
      );
      return result.rowCount === 1;
    });
    if (!updated) return jsonError("Your password has changed. Please sign in again.", 409);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not change staff password.", error);
    return jsonError("Unable to update your password.", 500);
  }
}
