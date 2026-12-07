import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("payments")
      .select("*, student_profiles(student_id, users(full_name)), receipts(receipt_number)")
      .order("payment_date", { ascending: false });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 503 });
    }

    const formatted = (data || []).map((p: any) => {
      const rec = Array.isArray(p.receipts) ? p.receipts[0] : p.receipts;
      return {
        id: p.id,
        student_id: p.student_id,
        student_name: p.student_profiles?.users?.full_name || "Unknown",
        student_login_id: p.student_profiles?.student_id || "STU0001",
        amount: Number(p.amount || 0),
        payment_method: p.payment_method,
        transaction_ref: p.utr_number || p.transaction_ref || null,
        payment_date: p.payment_date,
        status: p.status === "completed" ? "verified" : p.status,
        receipt_number: rec?.receipt_number || null,
        notes: p.notes,
        created_at: p.created_at,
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
