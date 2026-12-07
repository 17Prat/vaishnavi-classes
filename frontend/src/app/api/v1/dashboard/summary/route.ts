import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const [
      { count: totalStudents },
      { count: totalStaff },
      { data: payments },
      { data: studentFees },
    ] = await Promise.all([
      supabase.from("student_profiles").select("*", { count: "exact", head: true }),
      supabase.from("staff_profiles").select("*", { count: "exact", head: true }),
      supabase.from("payments").select("amount, status, payment_date"),
      supabase.from("student_fees").select("final_payable"),
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);

    const verifiedPayments = (payments || []).filter(
      (p: any) => p.status === "completed" || p.status === "verified"
    );
    const pendingVerifications = (payments || []).filter(
      (p: any) => p.status === "pending_verification"
    ).length;

    const totalCollected = verifiedPayments.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0
    );
    const todayCollected = verifiedPayments
      .filter((p: any) => String(p.payment_date || "").startsWith(todayStr))
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
    const monthlyCollected = verifiedPayments
      .filter((p: any) => String(p.payment_date || "").startsWith(monthStr))
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

    const totalFees = (studentFees || []).reduce(
      (sum: number, f: any) => sum + Number(f.final_payable || 0),
      0
    );

    const pendingAmount = Math.max(0, totalFees - totalCollected);
    const collectionRate = totalFees > 0 ? Math.round((totalCollected / totalFees) * 1000) / 10 : 0;

    return NextResponse.json({
      total_students: totalStudents || 0,
      total_staff: totalStaff || 0,
      total_fees: totalFees,
      total_collected: totalCollected,
      total_pending: pendingAmount,
      total_overdue: 0,
      today_collected: todayCollected,
      monthly_collected: monthlyCollected,
      collection_rate_percentage: collectionRate,
      pending_verifications_count: pendingVerifications,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
