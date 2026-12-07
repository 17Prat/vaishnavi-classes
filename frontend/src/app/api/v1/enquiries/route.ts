import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 503 });

    const formatted = (data || []).map((e: any) => ({
      ...e,
      customer_name: e.customer_name || e.student_name || "Visitor",
      mobile_number: e.mobile_number || e.phone || "",
      service_type: e.service_type || e.course_interested || "General",
      message: e.message || e.notes || "",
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
    const { data, error } = await supabase
      .from("enquiries")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        student_name: body.student_name || body.customer_name || body.fullName,
        phone: body.phone || body.mobile_number || body.mobileNumber,
        email: body.email || null,
        course_interested: body.course_interested || body.service_type || body.serviceType || null,
        notes: body.notes || body.message || null,
        status: "new",
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
