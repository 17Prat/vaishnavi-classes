import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("staff_profiles")
      .select("*, users(full_name, email, phone, is_active, login_id), staff_permissions(*)")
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
      permissions: s.staff_permissions || {},
    }));

    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
