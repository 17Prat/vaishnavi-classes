import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    const { data: payments } = await supabase
      .from("payments")
      .select("amount, payment_method, payment_date, status")
      .eq("institute_id", user.institute_id)
      .in("status", ["completed", "verified"]);

    const breakdown: Record<string, number> = {};
    const dailyMap: Record<string, number> = {};

    (payments || []).forEach((p: any) => {
      const m = (p.payment_method || "cash").toUpperCase();
      breakdown[m] = (breakdown[m] || 0) + Number(p.amount || 0);

      const dStr = String(p.payment_date || "").slice(0, 10);
      if (dStr) {
        dailyMap[dStr] = (dailyMap[dStr] || 0) + Number(p.amount || 0);
      }
    });

    const daily = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([period, collected]) => ({ period, collected, target: 20000 }));

    return NextResponse.json({
      daily,
      monthly: [],
      payment_methods_breakdown: breakdown,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
