import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: payments } = await supabase
      .from("payments")
      .select("amount, payment_method, payment_date, status")
      .eq("status", "completed");

    const methodMap: Record<string, number> = {};
    (payments || []).forEach((p: any) => {
      const m = p.payment_method || "cash";
      methodMap[m] = (methodMap[m] || 0) + Number(p.amount || 0);
    });

    const method_share = Object.entries(methodMap).map(([name, value]) => ({
      name: name.toUpperCase(),
      value,
    }));

    return NextResponse.json({
      daily_collection: [],
      method_share,
    });
  } catch {
    return NextResponse.json({
      daily_collection: [],
      method_share: [],
    });
  }
}
