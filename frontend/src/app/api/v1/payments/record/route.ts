import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase, user } = auth;
    const amount = Number(body.amount || 0);
    if (!body.student_id || amount <= 0) {
      return NextResponse.json({ detail: "Valid student_id and positive amount required" }, { status: 400 });
    }

    const { data: student } = await supabase
      .from("student_profiles")
      .select("*, users(full_name)")
      .eq("id", body.student_id)
      .eq("institute_id", user.institute_id)
      .maybeSingle();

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
        institute_id: student.institute_id,
        student_id: student.id,
        student_fee_id: feeRow?.id || null,
        collected_by_user_id: user.id,
        amount,
        payment_method: body.payment_method || "cash",
        utr_number: body.transaction_ref || null,
        status: "completed",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (pErr) return NextResponse.json({ detail: pErr.message }, { status: 400 });

    let balanceAfter = 0;
    if (feeRow) {
      const newPaid = Number(feeRow.paid_amount || 0) + amount;
      const finalPay = Number(feeRow.final_payable || 0);
      balanceAfter = Math.max(0, finalPay - newPaid);
      await supabase
        .from("student_fees")
        .update({
          paid_amount: newPaid,
          status: balanceAfter <= 0 && finalPay > 0 ? "paid" : "partial",
        })
        .eq("id", feeRow.id);

      const { data: instList } = await supabase
        .from("installments")
        .select("*")
        .eq("student_fee_id", feeRow.id)
        .order("due_date", { ascending: true });

      let rem = amount;
      for (const inst of instList || []) {
        if (rem <= 0) break;
        const due = Number(inst.amount || 0);
        const already = Number(inst.paid_amount || 0);
        const pending = Math.max(0, due - already);
        if (pending > 0) {
          const alloc = Math.min(rem, pending);
          const nextPaid = already + alloc;
          await supabase
            .from("installments")
            .update({
              paid_amount: nextPaid,
              status: nextPaid >= due ? "paid" : "partial",
            })
            .eq("id", inst.id);
          rem -= alloc;
        }
      }
    }

    const { count: recCount } = await supabase
      .from("receipts")
      .select("id", { count: "exact", head: true });
    const receiptNumber = `REC-2026-${String((recCount || 0) + 1).padStart(4, "0")}`;

    const recPayload: Record<string, any> = {
      institute_id: student.institute_id,
      payment_id: payment.id,
      receipt_number: receiptNumber,
      student_name: (student.users as any)?.full_name || "Student",
      student_login_id: student.student_id,
      amount,
      payment_method: body.payment_method || "cash",
      qr_code_data: `/verify-receipt/${receiptNumber}`,
      pdf_filename: `${receiptNumber}.pdf`,
    };

    const { error: recErr } = await supabase.from("receipts").insert({
      ...recPayload,
      balance_after: balanceAfter,
    });
    if (recErr) {
      await supabase.from("receipts").insert(recPayload);
    }

    return NextResponse.json({
      message: "Payment successfully verified and receipt issued",
      receipt_number: receiptNumber,
      pdf_url: `/verify-receipt/${receiptNumber}`,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
