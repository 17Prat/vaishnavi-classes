import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data: payments } = await supabase
      .from("payments")
      .select("amount, payment_method, payment_date, status")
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
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
