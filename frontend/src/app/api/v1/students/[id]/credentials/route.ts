import { NextRequest, NextResponse } from "next/server";
import { hashPassword, requireAuth } from "@/lib/auth-server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const body = await req.json();
    const { supabase, user } = auth;

    const newLoginId = body.login_id !== undefined ? String(body.login_id).trim() : undefined;
    const newPassword = body.password !== undefined ? String(body.password) : undefined;

    if (!newLoginId && !newPassword) {
      return NextResponse.json({ detail: "Provide a new Login ID or Password" }, { status: 400 });
    }

    const { data: student } = await supabase
      .from("student_profiles")
      .select("id, user_id, student_id, guardian_phone, users(id, full_name, phone, login_id)")
      .eq("id", id)
      .eq("institute_id", user.institute_id)
      .maybeSingle();

    if (!student || !student.user_id) {
      return NextResponse.json({ detail: "Student not found" }, { status: 404 });
    }

    const userUpdates: Record<string, any> = {};

    if (newLoginId && newLoginId.toLowerCase() !== String(student.student_id || "").toLowerCase()) {
      if (newLoginId.length < 3 || !/^[a-zA-Z0-9._@-]+$/.test(newLoginId)) {
        return NextResponse.json(
          { detail: "User ID must be at least 3 characters (letters, numbers, ., _, -, @)." },
          { status: 400 }
        );
      }
      const { data: dup } = await supabase
        .from("users")
        .select("id")
        .ilike("login_id", newLoginId)
        .neq("id", student.user_id)
        .maybeSingle();

      if (dup) {
        return NextResponse.json(
          { detail: `User ID "${newLoginId}" is already taken.` },
          { status: 409 }
        );
      }
      userUpdates.login_id = newLoginId;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json({ detail: "Password must be at least 6 characters" }, { status: 400 });
      }
      userUpdates.hashed_password = hashPassword(newPassword);
      userUpdates.must_change_password = false;
    }

    if (Object.keys(userUpdates).length > 0) {
      const { error: uErr } = await supabase.from("users").update(userUpdates).eq("id", student.user_id);
      if (uErr) return NextResponse.json({ detail: uErr.message }, { status: 400 });
    }

    if (userUpdates.login_id) {
      await supabase
        .from("student_profiles")
        .update({ student_id: userUpdates.login_id })
        .eq("id", student.id);
    }

    const finalLoginId = userUpdates.login_id || student.student_id;
    const stuUser = student.users as any;

    return NextResponse.json({
      message: "Student login credentials updated",
      student_id: student.id,
      login_id: finalLoginId,
      full_name: stuUser?.full_name || "Student",
      phone: stuUser?.phone || student.guardian_phone || "",
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Failed to update student credentials" }, { status: 500 });
  }
}
