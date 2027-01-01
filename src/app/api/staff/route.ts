import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth-api";
import { withStaff } from "@/lib/db";
import { jsonError, sameOrigin, validationError } from "@/lib/http";
import { createStaffSchema } from "@/lib/validation";

// // app/api/staff 
export async function GET() {
  const auth = await requireStaff();
  if (auth.response) return auth.response;
  if (auth.staff.role !== "admin") return jsonError("Administrator access is required.", 403);

  try {
    const staff = await withStaff(auth.staff, async (client) => {
      const result = await client.query(
        `SELECT id, full_name, email, role, created_at, disabled_at
         FROM staff_users ORDER BY created_at DESC`,
      );
      return result.rows;
    });
    return NextResponse.json({ staff });
  } catch (error) {
    console.error("Could not load staff accounts.", error);
    return jsonError("Unable to load staff accounts.", 500);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const auth = await requireStaff();
  if (auth.response) return auth.response;
  if (auth.staff.role !== "admin") return jsonError("Administrator access is required.", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const temporaryPassword = randomBytes(18).toString("base64url");
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  try {
    const created = await withStaff(auth.staff, async (client) => {
      const result = await client.query(
        `INSERT INTO staff_users (full_name, email, password_hash, role, must_change_password)
         VALUES ($1, $2, $3, $4, true)
         RETURNING id, full_name, email, role, created_at`,
        [parsed.data.fullName, parsed.data.email, passwordHash, parsed.data.role],
      );
      return result.rows[0];
    });
    return NextResponse.json({ staff: created, temporaryPassword }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return jsonError("An account with that email already exists.", 409);
    }
    console.error("Could not create staff account.", error);
    return jsonError("Unable to create staff account.", 500);
  }
}
