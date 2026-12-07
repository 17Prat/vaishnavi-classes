import { NextRequest, NextResponse } from "next/server";
import { hashPassword, requireAuth, signSessionToken, verifyPassword } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase, user } = auth;

    const currentPwd = String(body.current_password || "");
    const newLoginId = body.new_login_id !== undefined ? String(body.new_login_id).trim() : undefined;
    const newPwd = body.new_password !== undefined ? String(body.new_password) : undefined;

    if (!currentPwd) {
      return NextResponse.json({ detail: "Current password is required" }, { status: 400 });
    }
    if (!newLoginId && !newPwd) {
      return NextResponse.json({ detail: "Provide a new User ID or new password" }, { status: 400 });
    }

    const { data: dbUser } = await supabase
      .from("users")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!dbUser || !verifyPassword(currentPwd, dbUser.hashed_password || "")) {
      return NextResponse.json({ detail: "Current password is incorrect" }, { status: 401 });
    }

    const updates: Record<string, any> = {};

    if (newLoginId && newLoginId.toLowerCase() !== String(dbUser.login_id || "").toLowerCase()) {
      if (newLoginId.length < 3 || !/^[a-zA-Z0-9._@-]+$/.test(newLoginId)) {
        return NextResponse.json(
          { detail: "User ID must be at least 3 characters (letters, numbers, ., _, -, @)." },
          { status: 400 }
        );
      }
      const { data: existing } = await supabase
        .from("users")
        .select("id")
        .ilike("login_id", newLoginId)
        .neq("id", user.id)
        .maybeSingle();

      if (existing) {
        return NextResponse.json(
          { detail: `User ID "${newLoginId}" is already in use. Please choose another.` },
          { status: 409 }
        );
      }
      updates.login_id = newLoginId;
    }

    if (newPwd) {
      if (newPwd.length < 6) {
        return NextResponse.json({ detail: "New password must be at least 6 characters" }, { status: 400 });
      }
      updates.hashed_password = hashPassword(newPwd);
      updates.must_change_password = false;
    }

    const { data: updatedUser, error: uErr } = await supabase
      .from("users")
      .update(updates)
      .eq("id", user.id)
      .select("id, institute_id, login_id, role, full_name, email, phone, is_active, must_change_password")
      .single();

    if (uErr || !updatedUser) {
      return NextResponse.json({ detail: uErr?.message || "Failed to update credentials" }, { status: 400 });
    }

    if (updates.login_id) {
      if (updatedUser.role === "student") {
        await supabase
          .from("student_profiles")
          .update({ student_id: updates.login_id })
          .eq("user_id", user.id);
      } else if (updatedUser.role === "staff") {
        await supabase
          .from("staff_profiles")
          .update({ staff_id: updates.login_id })
          .eq("user_id", user.id);
      }
    }

    const refreshedToken = signSessionToken({
      sub: updatedUser.id,
      login_id: updatedUser.login_id,
      role: updatedUser.role,
      institute_id: updatedUser.institute_id,
      student_profile_id: user.student_profile_id || null,
      staff_profile_id: user.staff_profile_id || null,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    return NextResponse.json({
      message: "Credentials updated successfully",
      access_token: refreshedToken,
      user: {
        ...updatedUser,
        student_profile_id: user.student_profile_id || null,
        staff_profile_id: user.staff_profile_id || null,
        institute_name: "Vaishnavi Classes",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Error updating credentials" }, { status: 500 });
  }
}
