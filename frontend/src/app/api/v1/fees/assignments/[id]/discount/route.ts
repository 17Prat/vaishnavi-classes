import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const body = await req.json();
    const { supabase } = auth;

    const { data: feeRow } = await supabase
      .from("student_fees")
      .select("*, installments(*)")
      .eq("id", id)
      .eq("institute_id", auth.user.institute_id)
      .maybeSingle();

    if (!feeRow) {
      return NextResponse.json({ detail: "Fee assignment not found" }, { status: 404 });
    }

    const baseAmt = Number(feeRow.original_fee_amount || feeRow.total_amount || 0);
    const discType = String(body.discount_type || "none").toLowerCase();
    const discVal = Math.max(0, Number(body.discount_value || 0));
    let discAmt = 0;

    if (discType === "percentage") {
      discAmt = Math.round(((baseAmt * Math.min(discVal, 100)) / 100) * 100) / 100;
    } else if (discType === "fixed") {
      discAmt = Math.min(discVal, baseAmt);
    }

    const netPayable = Math.max(0, Math.round((baseAmt - discAmt) * 100) / 100);
    const paid = Number(feeRow.paid_amount || 0);
    const remBalance = Math.max(0, Math.round((netPayable - paid) * 100) / 100);

    const updateCore: Record<string, any> = {
      discount_amount: discAmt,
      final_payable: netPayable,
      status: remBalance <= 0 && paid > 0 ? "paid" : paid > 0 ? "partial" : "pending",
    };

    const { error: uErr } = await supabase
      .from("student_fees")
      .update({
        ...updateCore,
        discount_type: discType,
        discount_value: discVal,
        discount_reason: body.discount_reason || feeRow.discount_reason || null,
      })
      .eq("id", id);

    if (uErr) {
      await supabase.from("student_fees").update(updateCore).eq("id", id);
    }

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
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const clone = new NextRequest(req.url, {
    method: "PUT",
    headers: req.headers,
    body: JSON.stringify({ discount_type: "none", discount_value: 0, discount_reason: "Discount removed" }),
  });
  return PUT(clone, context);
}
