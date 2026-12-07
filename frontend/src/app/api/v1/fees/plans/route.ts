import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("fee_plans")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 503 });
    return NextResponse.json(data || []);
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
    const totalAmount =
      Number(body.admission_fee || 0) +
      Number(body.tuition_fee || 0) +
      Number(body.examination_fee || 0) +
      Number(body.library_fee || 0) +
      Number(body.transport_fee || 0) +
      Number(body.custom_fee || 0);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("fee_plans")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        course_id: body.course_id || null,
        name: body.name,
        description: body.description || null,
        admission_fee: Number(body.admission_fee || 0),
        tuition_fee: Number(body.tuition_fee || 0),
        examination_fee: Number(body.examination_fee || 0),
        library_fee: Number(body.library_fee || 0),
        transport_fee: Number(body.transport_fee || 0),
        custom_fee: Number(body.custom_fee || 0),
        total_amount: totalAmount,
        installment_frequency: body.installment_frequency || "quarterly",
        number_of_installments: Number(body.number_of_installments || 1),
        is_active: true,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
