import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase } = auth;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data: payments, error } = await supabase
      .from("payments")
      .select("amount, payment_method, status, payment_date")
      .eq("institute_id", auth.user.institute_id)
      .in("status", ["completed", "verified"])
      .gte("payment_date", thirtyDaysAgo);

    if (error) return NextResponse.json({ detail: error.message }, { status: 500 });

    const byMethod: Record<string, { amount: number; transactions: number }> = {};
    let totalCollected = 0;

    for (const p of payments || []) {
      const amt = Number(p.amount || 0);
      totalCollected += amt;
      const m = String(p.payment_method || "cash").toUpperCase();
      if (!byMethod[m]) byMethod[m] = { amount: 0, transactions: 0 };
      byMethod[m].amount += amt;
      byMethod[m].transactions += 1;
    }

    const paymentMethods = Object.entries(byMethod).map(([method, stats]) => ({
      method,
      amount: stats.amount,
      transactions: stats.transactions,
    }));

    return NextResponse.json({
      total_collected: totalCollected,
      total_transactions: (payments || []).length,
      payment_methods: paymentMethods,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
