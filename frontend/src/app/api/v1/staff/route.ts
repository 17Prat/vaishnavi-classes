import { NextRequest, NextResponse } from "next/server";
import { hashPassword, requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase } = auth;
    const { data, error } = await supabase
      .from("staff_profiles")
      .select("*, users(full_name, email, phone, is_active, login_id), staff_permissions(*)")
      .eq("institute_id", auth.user.institute_id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 500 });
    }

    const formatted = (data || []).map((s: any) => ({
      id: s.id,
      staff_id: s.staff_id,
      user_id: s.user_id,
      full_name: s.users?.full_name || "Unknown",
      email: s.users?.email || "",
      phone: s.users?.phone || "",
      designation: s.designation,
      joining_date: s.joining_date,
      status: s.status,
      permissions: Array.isArray(s.staff_permissions)
        ? s.staff_permissions[0] || {}
        : s.staff_permissions || {},
    }));

    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase } = auth;

    const { count } = await supabase
      .from("staff_profiles")
      .select("id", { count: "exact", head: true })
      .eq("institute_id", auth.user.institute_id);

    const nextNum = (count || 0) + 1;
    const staffId = `STF${String(nextNum).padStart(4, "0")}`;
    const initialPwd = body.custom_password || "staff123";

    const { data: user, error: userErr } = await supabase
      .from("users")
      .insert({
        institute_id: auth.user.institute_id,
        login_id: staffId,
        hashed_password: hashPassword(initialPwd),
        role: "staff",
        full_name: body.full_name,
        email: body.email || null,
        phone: body.phone || null,
        is_active: true,
        must_change_password: true,
      })
      .select()
      .single();

    if (userErr || !user) {
      return NextResponse.json({ detail: userErr?.message || "Failed to create staff user" }, { status: 400 });
    }

    const { data: profile, error: profErr } = await supabase
      .from("staff_profiles")
      .insert({
        user_id: user.id,
        institute_id: auth.user.institute_id,
        staff_id: staffId,
        designation: body.designation || "Accountant / Cashier",
        qualification: body.qualification || null,
      })
      .select()
      .single();

    if (profErr || !profile) {
      return NextResponse.json({ detail: profErr?.message || "Failed to create staff profile" }, { status: 400 });
    }

    await supabase.from("staff_permissions").insert({
      staff_profile_id: profile.id,
      can_collect_fees: body.can_collect_fees ?? true,
      can_verify_upi: body.can_verify_upi ?? true,
      can_send_reminders: body.can_send_reminders ?? true,
      can_view_reports: body.can_view_reports ?? true,
      can_manage_students: body.can_manage_students ?? false,
    });

    return NextResponse.json({ ...profile, full_name: user.full_name }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
