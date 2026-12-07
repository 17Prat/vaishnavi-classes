import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { generateNextSequentialCode, hashPassword, signSessionToken, verifyPassword } from "@/lib/auth-server";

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
    const requestedRole = String(body.role || "student").toLowerCase();
    const role: "student" | "staff" | "admin" =
      requestedRole === "admin" ? "admin" : requestedRole === "staff" ? "staff" : "student";

    if (!fullName || !phone || password.length < 6) {
      return NextResponse.json(
        { detail: "Full name, mobile number, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    let instituteId = "inst-vaishnavi-01";

    // Creating an Admin account requires verification of an existing active Admin
    if (role === "admin") {
      const authLoginId = String(body.admin_auth_login_id || "").trim().toUpperCase();
      const authPwd = String(body.admin_auth_password || "");
      if (!authLoginId || !authPwd) {
        return NextResponse.json(
          { detail: "Existing Admin Login ID & Password are required to create a new Admin account." },
          { status: 403 }
        );
      }

      const { data: existingAdmin } = await supabase
        .from("users")
        .select("id, institute_id, role, hashed_password, is_active")
        .ilike("login_id", authLoginId)
        .eq("role", "admin")
        .maybeSingle();

      if (
        !existingAdmin ||
        !existingAdmin.is_active ||
        !verifyPassword(authPwd, existingAdmin.hashed_password || "")
      ) {
        return NextResponse.json(
          { detail: "Invalid existing Admin authorization credentials. Admin account creation denied." },
          { status: 403 }
        );
      }
      instituteId = existingAdmin.institute_id || instituteId;
    }

    const prefix = role === "admin" ? "ADM" : role === "staff" ? "STF" : "STU";
    const requestedLoginId = String(body.custom_login_id || body.login_id || "").trim();
    let loginId = "";

    if (requestedLoginId) {
      if (requestedLoginId.length < 3 || !/^[a-zA-Z0-9._@-]+$/.test(requestedLoginId)) {
        return NextResponse.json(
          { detail: "Custom User ID must be at least 3 characters (letters, numbers, ., _, -, @)." },
          { status: 400 }
        );
      }
      const { data: dupUser } = await supabase
        .from("users")
        .select("id")
        .ilike("login_id", requestedLoginId)
        .maybeSingle();
      if (dupUser) {
        return NextResponse.json(
          { detail: `User ID "${requestedLoginId}" is already taken. Please choose another.` },
          { status: 409 }
        );
      }
      loginId = requestedLoginId;
    } else {
      loginId = await generateNextSequentialCode(supabase, "users", "login_id", prefix);
    }
    const hashedPassword = hashPassword(password);

    const { data: user, error: userErr } = await supabase
      .from("users")
      .insert({
        institute_id: instituteId,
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

      // Auto-enroll into selected batch (or matching batch by course_interest) if present
      if (studentProfileId) {
        let targetBatchId: string | null = body.batch_id || null;
        if (!targetBatchId && body.course_interest) {
          const { data: matchedBatch } = await supabase
            .from("batches")
            .select("id")
            .ilike("name", `%${String(body.course_interest).trim()}%`)
            .limit(1)
            .maybeSingle();
          targetBatchId = matchedBatch?.id || null;
        }
        if (targetBatchId) {
          let { data: ay } = await supabase
            .from("academic_years")
            .select("id")
            .eq("is_current", true)
            .limit(1)
            .maybeSingle();
          if (!ay) {
            const { data: createdAy } = await supabase
              .from("academic_years")
              .insert({
                institute_id: user.institute_id,
                name: "2026-2027",
                start_date: "2026-04-01",
                end_date: "2027-03-31",
                is_current: true,
              })
              .select()
              .single();
            ay = createdAy;
          }
          if (ay) {
            await supabase.from("enrollments").insert({
              student_id: studentProfileId,
              batch_id: targetBatchId,
              academic_year_id: ay.id,
              roll_number: loginId.replace("STU", "R-"),
              status: "active",
            });
          }
        }
      }
    } else if (role === "staff") {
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

    const permissions =
      role === "admin"
        ? {
            can_collect_fees: true,
            can_verify_upi: true,
            can_send_reminders: true,
            can_view_reports: true,
            can_manage_students: true,
          }
        : {};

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
          permissions,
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
