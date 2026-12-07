import { NextRequest, NextResponse } from "next/server";
import { hashPassword, requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const userId = String(body.user_id || "").trim();
    const newPassword = String(body.new_password || "");

    if (!userId || newPassword.length < 6) {
      return NextResponse.json(
        { detail: "Valid user_id and password (min 6 characters) required." },
        { status: 400 }
      );
    }

    const { error } = await auth.supabase
      .from("users")
      .update({
        hashed_password: hashPassword(newPassword),
        must_change_password: false,
      })
      .eq("id", userId)
      .eq("institute_id", auth.user.institute_id);

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: "Password reset successfully" });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Error resetting password" }, { status: 500 });
  }
}
