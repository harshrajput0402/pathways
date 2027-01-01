import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const user = await getStaffSession();
    if (!user) return jsonError("Please sign in to continue.", 401);
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Could not load staff session.", error);
    return jsonError("Unable to verify your session.", 500);
  }
}
