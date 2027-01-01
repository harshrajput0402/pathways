import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth-api";
import { withStaff } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET() {
  const auth = await requireStaff();
  if (auth.response) return auth.response;
  try {
    const providers = await withStaff(auth.staff, async (client) => {
      const result = await client.query(
        `SELECT id, full_name, email, areas, languages, specializations
         FROM providers WHERE active = true ORDER BY full_name`,
      );
      return result.rows;
    });
    return NextResponse.json({ providers });
  } catch (error) {
    console.error("Could not load advisor list.", error);
    return jsonError("Unable to load advisors.", 500);
  }
}
