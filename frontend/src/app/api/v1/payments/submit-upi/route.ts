import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("payments")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        student_id: body.student_id || "stu-prof-01",
        amount: Number(body.amount || 0),
        payment_method: "upi",
        transaction_ref: body.transaction_ref,
        payment_date: new Date().toISOString().slice(0, 10),
        status: "pending_verification",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json({ message: "UPI reference submitted for verification", payment: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
