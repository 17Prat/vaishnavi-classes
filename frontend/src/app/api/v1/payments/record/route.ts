import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();
    const amount = Number(body.amount || 0);
    if (!body.student_id || amount <= 0) {
      return NextResponse.json({ detail: "Valid student_id and positive amount required" }, { status: 400 });
    }

    const { data: student } = await supabase
      .from("student_profiles")
      .select("*, users(full_name)")
      .eq("id", body.student_id)
      .single();

    if (!student) {
      return NextResponse.json({ detail: "Student not found" }, { status: 404 });
    }

    const { data: payment, error: pErr } = await supabase
      .from("payments")
      .insert({
        institute_id: student.institute_id || "inst-vaishnavi-01",
        student_id: student.id,
        amount,
        payment_method: body.payment_method || "cash",
        transaction_ref: body.transaction_ref || null,
        payment_date: body.payment_date || new Date().toISOString().slice(0, 10),
        status: "verified",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (pErr) return NextResponse.json({ detail: pErr.message }, { status: 400 });

    const { count: recCount } = await supabase
      .from("receipts")
      .select("id", { count: "exact", head: true });
    const receiptNumber = `REC-2026-${String((recCount || 0) + 1).padStart(4, "0")}`;

    await supabase.from("receipts").insert({
      payment_id: payment.id,
      receipt_number: receiptNumber,
      amount_paid: amount,
      balance_after: 0,
      qr_code_data: `https://vaishnavi-classes.netlify.app/verify-receipt/${receiptNumber}`,
      pdf_filename: `${receiptNumber}.pdf`,
    });

    return NextResponse.json({
      message: "Payment successfully verified and receipt issued",
      receipt_number: receiptNumber,
      pdf_url: `/verify-receipt/${receiptNumber}`,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
