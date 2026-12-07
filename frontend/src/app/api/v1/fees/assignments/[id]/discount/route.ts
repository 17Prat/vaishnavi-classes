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

    const { data: asgn } = await supabase
      .from("student_fee_assignments")
      .select("*")
      .eq("id", id)
      .single();

    if (!asgn) {
      return NextResponse.json({ detail: "Fee assignment not found" }, { status: 404 });
    }

    const baseAmt = Number(asgn.original_fee_amount || asgn.base_amount || 0);
    const discType = String(body.discount_type || "none").toLowerCase();
    const discVal = Number(body.discount_value || 0);
    let discAmt = 0;

    if (discType === "percentage") {
      discAmt = Math.round(((baseAmt * discVal) / 100) * 100) / 100;
    } else if (discType === "fixed") {
      discAmt = Math.min(discVal, baseAmt);
    }

    const netPayable = Math.max(0, baseAmt - discAmt - Number(asgn.scholarship_amount || 0));
    const remBalance = Math.max(0, netPayable - Number(asgn.total_paid || 0));

    await supabase
      .from("student_fee_assignments")
      .update({
        discount_type: discType,
        discount_value: discVal,
        discount_amount: discAmt,
        discount_reason: body.discount_reason || asgn.discount_reason,
        net_payable: netPayable,
        remaining_balance: remBalance,
        status: remBalance <= 0 && Number(asgn.total_paid || 0) > 0 ? "paid" : Number(asgn.total_paid || 0) > 0 ? "partial" : "pending",
      })
      .eq("id", id);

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
