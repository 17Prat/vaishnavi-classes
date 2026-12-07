import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const body = await req.json();
    const reason = String(body.reason || "").trim();
    if (reason.length < 3) {
      return NextResponse.json({ detail: "Reversal reason (min 3 characters) is required." }, { status: 400 });
    }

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
    if (payment.status !== "completed" && payment.status !== "verified") {
      return NextResponse.json({ detail: "Only verified payments can be reversed" }, { status: 400 });
    }

    const amt = Number(payment.amount || 0);

    await supabase
      .from("payments")
      .update({
        status: "reversed",
        notes: `${payment.notes ? payment.notes + " | " : ""}REVERSED: ${reason}`,
      })
      .eq("id", id);

    const { data: feeRow } = await supabase
      .from("student_fees")
      .select("*")
      .eq("student_id", payment.student_id)
      .limit(1)
      .maybeSingle();

    if (feeRow) {
      const nextPaid = Math.max(0, Number(feeRow.paid_amount || 0) - amt);
      await supabase
        .from("student_fees")
        .update({
          paid_amount: nextPaid,
          status: nextPaid > 0 ? "partial" : "pending",
        })
        .eq("id", feeRow.id);

      const { data: instList } = await supabase
        .from("installments")
        .select("*")
        .eq("student_fee_id", feeRow.id)
        .order("due_date", { ascending: false });

      let toUndo = amt;
      for (const inst of instList || []) {
        if (toUndo <= 0) break;
        const paid = Number(inst.paid_amount || 0);
        if (paid > 0) {
          const dec = Math.min(toUndo, paid);
          const nextInstPaid = paid - dec;
          await supabase
            .from("installments")
            .update({
              paid_amount: nextInstPaid,
              status: nextInstPaid <= 0 ? "pending" : "partial",
            })
            .eq("id", inst.id);
          toUndo -= dec;
        }
      }
    }

    return NextResponse.json({
      message: "Payment reversed successfully and ledger restored",
      status: "reversed",
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Reversal failed" }, { status: 500 });
  }
}
