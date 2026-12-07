import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { hashPassword, signSessionToken } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const fullName = String(body.full_name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = body.email ? String(body.email).trim() : null;
    const password = String(body.password || "");
    // Self-registration only permits student or staff (never admin)
    const role = body.role === "staff" ? "staff" : "student";

    if (!fullName || !phone || password.length < 6) {
      return NextResponse.json(
        { detail: "Full name, mobile number, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const prefix = role === "staff" ? "STF" : "STU";
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("role", role);

    const nextNum = (count || 0) + 1;
    const loginId = `${prefix}${String(nextNum).padStart(4, "0")}`;
    const hashedPassword = hashPassword(password);

    const { data: user, error: userErr } = await supabase
      .from("users")
      .insert({
        institute_id: "inst-vaishnavi-01",
        login_id: loginId,
        hashed_password: hashedPassword,
        role,
        full_name: fullName,
        email,
        phone,
        is_active: true,
        must_change_password: false,
      })
      .select()
      .single();

    if (userErr || !user) {
      return NextResponse.json({ detail: userErr?.message || "Registration failed" }, { status: 400 });
    }

    let studentProfileId: string | null = null;
    let staffProfileId: string | null = null;

    if (role === "student") {
      const { data: prof } = await supabase
        .from("student_profiles")
        .insert({
          user_id: user.id,
          institute_id: user.institute_id,
          student_id: loginId,
          guardian_phone: phone,
        })
        .select()
        .single();
      studentProfileId = prof?.id || null;
    } else {
      const { data: stProf } = await supabase
        .from("staff_profiles")
        .insert({
          user_id: user.id,
          institute_id: user.institute_id,
          staff_id: loginId,
          designation: "Faculty / Staff",
        })
        .select()
        .single();
      staffProfileId = stProf?.id || null;
      if (staffProfileId) {
        await supabase.from("staff_permissions").insert({
          staff_profile_id: staffProfileId,
          can_collect_fees: true,
          can_verify_upi: false,
          can_send_reminders: true,
          can_view_reports: false,
          can_manage_students: false,
        });
      }
    }

    const token = signSessionToken({
      sub: user.id,
      login_id: user.login_id,
      role,
      institute_id: user.institute_id,
      student_profile_id: studentProfileId,
      staff_profile_id: staffProfileId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    return NextResponse.json(
      {
        access_token: token,
        token_type: "bearer",
        user: {
          id: user.id,
          institute_id: user.institute_id,
          login_id: user.login_id,
          role: user.role,
          full_name: user.full_name,
          email: user.email,
          phone: user.phone,
          is_active: user.is_active,
          must_change_password: false,
          permissions: {},
          student_profile_id: studentProfileId,
          staff_profile_id: staffProfileId,
          institute_name: "Vaishnavi Classes",
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Registration error" }, { status: 500 });
  }
}
