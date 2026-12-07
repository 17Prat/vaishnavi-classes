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

    const { data: feeRow } = await supabase
      .from("student_fees")
      .select("*")
      .eq("student_id", student.id)
      .limit(1)
      .maybeSingle();

    const { data: payment, error: pErr } = await supabase
      .from("payments")
      .insert({
        institute_id: student.institute_id || "inst-vaishnavi-01",
        student_id: student.id,
        student_fee_id: feeRow?.id || null,
        amount,
        payment_method: body.payment_method || "cash",
        utr_number: body.transaction_ref || null,
        status: "completed",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (pErr) return NextResponse.json({ detail: pErr.message }, { status: 400 });

    if (feeRow) {
      const newPaid = Number(feeRow.paid_amount || 0) + amount;
      const finalPay = Number(feeRow.final_payable || 0);
      await supabase
        .from("student_fees")
        .update({
          paid_amount: newPaid,
          status: newPaid >= finalPay && finalPay > 0 ? "paid" : "partial",
        })
        .eq("id", feeRow.id);
    }

    const { count: recCount } = await supabase
      .from("receipts")
      .select("id", { count: "exact", head: true });
    const receiptNumber = `REC-2026-${String((recCount || 0) + 1).padStart(4, "0")}`;

    await supabase.from("receipts").insert({
      institute_id: student.institute_id || "inst-vaishnavi-01",
      payment_id: payment.id,
      receipt_number: receiptNumber,
      student_name: (student.users as any)?.full_name || "Student",
      student_login_id: student.student_id,
      amount,
      payment_method: body.payment_method || "cash",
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
