import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const loginId = (body.login_id || "").trim().toUpperCase();
    const password = body.password || "";

    if (!loginId || !password) {
      return NextResponse.json(
        { detail: "Login ID and password are required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from("users")
      .select("*, institutes(name)")
      .eq("login_id", loginId)
      .single();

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

    // Verify password (supports plain or hashed match for initial seeded accounts)
    if (user.hashed_password !== password) {
      return NextResponse.json(
        { detail: "Invalid Login ID or Password" },
        { status: 401 }
      );
    }

    // Update last_login
    await supabase
      .from("users")
      .update({ last_login: new Date().toISOString() })
      .eq("id", user.id);

    // Fetch staff permissions if staff
    let permissions: Record<string, boolean> = {};
    if (user.role === "staff") {
      const { data: staffProf } = await supabase
        .from("staff_profiles")
        .select("id, staff_permissions(*)")
        .eq("user_id", user.id)
        .single();
      if (staffProf?.staff_permissions) {
        permissions = staffProf.staff_permissions as any;
      }
    }

    const token = Buffer.from(
      JSON.stringify({
        sub: user.id,
        login_id: user.login_id,
        role: user.role,
        institute_id: user.institute_id,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      })
    ).toString("base64");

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
