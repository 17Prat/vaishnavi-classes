import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    const { data: feeRow } = await supabase
      .from("student_fees")
      .select("*, installments(*)")
      .eq("id", id)
      .single();

    if (!feeRow) {
      return NextResponse.json({ detail: "Fee assignment not found" }, { status: 404 });
    }

    const baseAmt = Number(feeRow.total_amount || 0);
    const discType = String(body.discount_type || "none").toLowerCase();
    const discVal = Number(body.discount_value || 0);
    let discAmt = 0;

    if (discType === "percentage") {
      discAmt = Math.round(((baseAmt * discVal) / 100) * 100) / 100;
    } else if (discType === "fixed") {
      discAmt = Math.min(discVal, baseAmt);
    }

    const netPayable = Math.max(0, baseAmt - discAmt);
    const paid = Number(feeRow.paid_amount || 0);
    const remBalance = Math.max(0, netPayable - paid);

    await supabase
      .from("student_fees")
      .update({
        discount_amount: discAmt,
        final_payable: netPayable,
        status: remBalance <= 0 && paid > 0 ? "paid" : paid > 0 ? "partial" : "pending",
      })
      .eq("id", id);

    // Recalculate unpaid installments
    const unpaid = (feeRow.installments || []).filter((i: any) => i.status !== "paid");
    if (unpaid.length > 0) {
      const share = Math.round((remBalance / unpaid.length) * 100) / 100;
      for (let idx = 0; idx < unpaid.length; idx++) {
        const inst = unpaid[idx];
        const newAmt =
          idx === unpaid.length - 1
            ? Math.round((remBalance - share * (unpaid.length - 1)) * 100) / 100
            : share;
        await supabase
          .from("installments")
          .update({ amount: Number(inst.paid_amount || 0) + newAmt })
          .eq("id", inst.id);
      }
    }

    return NextResponse.json({
      message: "Discount updated",
      original_fees: baseAmt,
      discount_amount: discAmt,
      net_payable: netPayable,
      remaining_balance: remBalance,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
