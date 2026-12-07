import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("fee_structures")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 503 });

    const formatted = (data || []).map((f: any) => {
      const total = Number(f.total_amount || 0);
      return {
        id: f.id,
        name: f.name,
        description: f.description,
        admission_fee: 0,
        tuition_fee: total,
        examination_fee: 0,
        library_fee: 0,
        transport_fee: 0,
        custom_fee: 0,
        total_amount: total,
        installment_frequency: f.frequency || "quarterly",
        number_of_installments: f.frequency === "full" ? 1 : f.frequency === "monthly" ? 12 : 3,
        is_active: true,
        created_at: f.created_at,
      };
    });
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
    const totalAmount =
      Number(body.admission_fee || 0) +
      Number(body.tuition_fee || 0) +
      Number(body.examination_fee || 0) +
      Number(body.library_fee || 0) +
      Number(body.transport_fee || 0) +
      Number(body.custom_fee || 0);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("fee_structures")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        name: body.name,
        total_amount: totalAmount,
        frequency: body.installment_frequency || "quarterly",
        description: body.description || null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(
      {
        ...data,
        admission_fee: Number(body.admission_fee || 0),
        tuition_fee: Number(body.tuition_fee || totalAmount),
        examination_fee: Number(body.examination_fee || 0),
        library_fee: Number(body.library_fee || 0),
        transport_fee: Number(body.transport_fee || 0),
        custom_fee: Number(body.custom_fee || 0),
        installment_frequency: data.frequency,
        number_of_installments: Number(body.number_of_installments || 3),
        is_active: true,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
