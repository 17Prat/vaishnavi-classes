import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("student_profiles")
      .select("*, users(full_name, email, phone, is_active, login_id)")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 503 });
    }

    const formatted = (data || []).map((s: any) => ({
      id: s.id,
      student_id: s.student_id,
      user_id: s.user_id,
      full_name: s.users?.full_name || "Unknown",
      email: s.users?.email || "",
      phone: s.users?.phone || "",
      guardian_name: s.guardian_name,
      guardian_phone: s.guardian_phone,
      admission_date: s.admission_date,
      status: s.status,
      is_active: s.users?.is_active ?? true,
      total_fee: 0,
      total_paid: 0,
      remaining_balance: 0,
    }));

    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    const { count } = await supabase
      .from("student_profiles")
      .select("id", { count: "exact", head: true });

    const nextNum = (count || 0) + 1;
    const studentId = body.student_id || `STU${String(nextNum).padStart(4, "0")}`;

    const { data: user, error: userErr } = await supabase
      .from("users")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        login_id: studentId,
        hashed_password: body.password || "student123",
        role: "student",
        full_name: body.full_name,
        email: body.email || null,
        phone: body.phone || null,
      })
      .select()
      .single();

    if (userErr) {
      return NextResponse.json({ detail: userErr.message }, { status: 400 });
    }

    const { data: profile, error: profErr } = await supabase
      .from("student_profiles")
      .insert({
        user_id: user.id,
        institute_id: user.institute_id,
        student_id: studentId,
        guardian_name: body.guardian_name || null,
        guardian_phone: body.guardian_phone || null,
        address: body.address || null,
      })
      .select()
      .single();

    if (profErr) {
      return NextResponse.json({ detail: profErr.message }, { status: 400 });
    }

    return NextResponse.json(
      { ...profile, full_name: user.full_name, email: user.email, phone: user.phone },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
