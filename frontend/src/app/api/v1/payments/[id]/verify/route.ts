import { NextRequest, NextResponse } from "next/server";
import { generateNextSequentialCode, requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const body = await req.json();
    const action = body.action === "reject" ? "reject" : "verify";
    const { supabase } = auth;

    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("id", id)
      .eq("institute_id", auth.user.institute_id)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json({ detail: "Payment not found" }, { status: 404 });
    }
    if (payment.status !== "pending_verification") {
      return NextResponse.json({ detail: "Payment is not pending verification" }, { status: 400 });
    }

    if (action === "reject") {
      await supabase
        .from("payments")
        .update({
          status: "rejected",
          notes: body.notes || payment.notes,
        })
        .eq("id", id);
      return NextResponse.json({ message: "Payment submission rejected", status: "rejected" });
    }

    // Verify & allocate to student fee ledger
    const amt = Number(payment.amount || 0);
    await supabase
      .from("payments")
      .update({
        status: "completed",
        collected_by_user_id: auth.user.id,
        notes: body.notes || payment.notes,
      })
      .eq("id", id);

    const { data: feeRow } = await supabase
      .from("student_fees")
      .select("*")
      .eq("student_id", payment.student_id)
      .limit(1)
      .maybeSingle();

    let balanceAfter = 0;
    if (feeRow) {
      const newPaid = Number(feeRow.paid_amount || 0) + amt;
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

      let remainingToAlloc = amt;
      for (const inst of instList || []) {
        if (remainingToAlloc <= 0) break;
        const due = Number(inst.amount || 0);
        const already = Number(inst.paid_amount || 0);
        const pending = Math.max(0, due - already);
        if (pending > 0) {
          const alloc = Math.min(remainingToAlloc, pending);
          const nextPaid = already + alloc;
          await supabase
            .from("installments")
            .update({
              paid_amount: nextPaid,
              status: nextPaid >= due ? "paid" : "partial",
            })
            .eq("id", inst.id);
          remainingToAlloc -= alloc;
        }
      }
    }

    const { data: student } = await supabase
      .from("student_profiles")
      .select("student_id, users(full_name)")
      .eq("id", payment.student_id)
      .maybeSingle();

    const receiptNumber = await generateNextSequentialCode(supabase, "receipts", "receipt_number", "REC-2026-");

    const recPayload: Record<string, any> = {
      institute_id: payment.institute_id,
      payment_id: payment.id,
      receipt_number: receiptNumber,
      student_name: (student?.users as any)?.full_name || "Student",
      student_login_id: student?.student_id || "STU0001",
      amount: amt,
      payment_method: payment.payment_method || "upi",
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
      message: "Payment verified and official receipt issued",
      receipt_number: receiptNumber,
      balance_after: balanceAfter,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Verification failed" }, { status: 500 });
  }
}
