import { NextResponse } from "next/server";
import { getStaffSession, SESSION_COOKIE, type StaffSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export async function requireStaff(): Promise<
  { staff: StaffSession; response?: never } | { staff?: never; response: NextResponse }
> {
  try {
    const staff = await getStaffSession();
    if (!staff) return { response: jsonError("Please sign in to continue.", 401) };
    if (staff.mustChangePassword) {
      return { response: jsonError("Change your temporary password before using the console.", 403) };
    }
    return { staff };
  } catch (error) {
    console.error("Could not verify staff session.", error);
    return { response: jsonError("Unable to verify your session.", 500) };
  }
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
