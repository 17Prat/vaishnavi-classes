import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("institute_id", user.institute_id)
      .eq("is_read", false);
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "ok" });
  }
}
