import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();

    if (!token) {
      return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });
    }

    let payload: any;
    try {
      payload = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    } catch {
      return NextResponse.json({ detail: "Invalid token" }, { status: 401 });
    }

    if (!payload?.sub || (payload.exp && Date.now() > payload.exp)) {
      return NextResponse.json({ detail: "Token expired" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from("users")
      .select("*, institutes(name)")
      .eq("id", payload.sub)
      .single();

    if (error || !user) {
      return NextResponse.json({ detail: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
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
      permissions: {},
      institute_name: (user.institutes as any)?.name || "Vaishnavi Classes",
    });
  } catch (err: any) {
    return NextResponse.json(
      { detail: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
