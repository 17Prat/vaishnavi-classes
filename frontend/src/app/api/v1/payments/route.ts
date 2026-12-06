import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("payments")
      .select("*, student_profiles(student_id, users(full_name))")
      .order("payment_date", { ascending: false });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    const { data: payment, error } = await supabase
      .from("payments")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        student_id: body.student_id,
        student_fee_id: body.student_fee_id || null,
        installment_id: body.installment_id || null,
        amount: body.amount,
        payment_method: body.payment_method || "cash",
        utr_number: body.utr_number || null,
        status: body.payment_method === "upi" && !body.verified ? "pending_verification" : "completed",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 400 });
    }

    return NextResponse.json(payment, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
