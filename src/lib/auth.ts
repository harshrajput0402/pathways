import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { withActor, type StaffIdentity } from "@/lib/db";

export const SESSION_COOKIE = "pathways_session";
const SESSION_DAYS = 7;

export type StaffSession = StaffIdentity & {
  fullName: string;
  email: string;
  mustChangePassword: boolean;
};

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sessionExpiry(): Date {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  return withActor("session", async (client) => {
    const result = await client.query<{
      id: string;
      role: "admin" | "employee";
      full_name: string;
      email: string;
      must_change_password: boolean;
    }>(
      `SELECT staff.id, staff.role, staff.full_name, staff.email, staff.must_change_password
       FROM staff_sessions session
       JOIN staff_users staff ON staff.id = session.staff_id
       WHERE session.token_hash = $1
         AND session.expires_at > now()
         AND staff.disabled_at IS NULL
       LIMIT 1`,
      [hashSessionToken(token)],
    );
    const user = result.rows[0];
    if (!user) return null;
    return {
      id: user.id,
      role: user.role,
      fullName: user.full_name,
      email: user.email,
      mustChangePassword: user.must_change_password,
    };
  });
}
