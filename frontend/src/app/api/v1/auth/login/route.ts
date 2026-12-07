import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  hashPassword,
  needsPasswordRehash,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const rawIdentifier = (body.login_id || "").trim();
    const loginIdUpper = rawIdentifier.toUpperCase();
    const password = body.password || "";

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { detail: "Login ID and password are required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Lookup by login_id (case-insensitive), then fallback to phone, email, or full_name
    let { data: user, error } = await supabase
      .from("users")
      .select("*, institutes(name)")
      .ilike("login_id", rawIdentifier)
      .maybeSingle();

    if (!user && rawIdentifier) {
      const digits = rawIdentifier.replace(/\D/g, "");
      const phoneExpr = digits.length >= 8 ? `phone.ilike.%${digits.slice(-10)}%,` : "";
      const { data: byPhoneOrEmail } = await supabase
        .from("users")
        .select("*, institutes(name)")
        .or(`${phoneExpr}email.ilike.${rawIdentifier}`)
        .limit(1)
        .maybeSingle();
      user = byPhoneOrEmail;
    }

    if (!user && rawIdentifier) {
      const { data: nameMatches } = await supabase
        .from("users")
        .select("*, institutes(name)")
        .ilike("full_name", rawIdentifier)
        .limit(5);

      if (Array.isArray(nameMatches) && nameMatches.length > 0) {
        user =
          nameMatches.find(
            (candidate: any) => candidate.is_active && verifyPassword(password, candidate.hashed_password)
          ) || nameMatches[0];
      }
    }

    if (error || !user) {
      return NextResponse.json(
        { detail: "Invalid Login ID or Password" },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return NextResponse.json(
        { detail: "Account is deactivated. Contact Admin." },
        { status: 403 }
      );
    }

    if (!verifyPassword(password, user.hashed_password)) {
      return NextResponse.json(
        { detail: "Invalid Login ID or Password" },
        { status: 401 }
      );
    }

    // Automatically upgrade legacy unhashed seed passwords to scrypt$salt$hash
    const updateFields: Record<string, any> = {
      last_login: new Date().toISOString(),
    };
    if (needsPasswordRehash(user.hashed_password)) {
      updateFields.hashed_password = hashPassword(password);
    }
    await supabase.from("users").update(updateFields).eq("id", user.id);

    // Fetch role profile IDs and permissions
    let permissions: Record<string, boolean> = {};
    let staffProfileId: string | null = null;
    let studentProfileId: string | null = null;

    if (user.role === "staff") {
      const { data: staffProf } = await supabase
        .from("staff_profiles")
        .select("id, staff_permissions(*)")
        .eq("user_id", user.id)
        .maybeSingle();
      staffProfileId = staffProf?.id || null;
      if (staffProf?.staff_permissions) {
        permissions = (Array.isArray(staffProf.staff_permissions)
          ? staffProf.staff_permissions[0]
          : staffProf.staff_permissions) as any;
      }
    } else if (user.role === "student") {
      const { data: stuProf } = await supabase
        .from("student_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      studentProfileId = stuProf?.id || null;
    }

    const token = signSessionToken({
      sub: user.id,
      login_id: user.login_id,
      role: user.role,
      institute_id: user.institute_id,
      student_profile_id: studentProfileId,
      staff_profile_id: staffProfileId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    const userResponse = {
      id: user.id,
      institute_id: user.institute_id,
      login_id: user.login_id,
      role: user.role,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      avatar_url: user.avatar_url,
      is_active: user.is_active,
      must_change_password: user.must_change_password,
      permissions,
      student_profile_id: studentProfileId,
      staff_profile_id: staffProfileId,
      institute_name: (user.institutes as any)?.name || "Vaishnavi Classes",
    };

    return NextResponse.json({
      access_token: token,
      token_type: "bearer",
      user: userResponse,
    });
  } catch (err: any) {
    return NextResponse.json(
      { detail: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
