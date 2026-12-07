import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    const [
      { count: totalStudents },
      { count: totalStaff },
      { data: payments },
      { data: studentFees },
      { data: overdueInstallments },
    ] = await Promise.all([
      supabase.from("student_profiles").select("*", { count: "exact", head: true }).eq("institute_id", user.institute_id),
      supabase.from("staff_profiles").select("*", { count: "exact", head: true }).eq("institute_id", user.institute_id),
      supabase.from("payments").select("amount, status, payment_date").eq("institute_id", user.institute_id),
      supabase.from("student_fees").select("final_payable").eq("institute_id", user.institute_id),
      supabase.from("installments").select("amount, paid_amount, due_date, status, student_fees!inner(institute_id)").neq("status", "paid").lt("due_date", new Date().toISOString().slice(0, 10)),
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

    const totalOverdue = (overdueInstallments || [])
      .filter((i: any) => (i.student_fees as any)?.institute_id === user.institute_id)
      .reduce((sum: number, i: any) => sum + Math.max(0, Number(i.amount || 0) - Number(i.paid_amount || 0)), 0);

    const pendingAmount = Math.max(0, totalFees - totalCollected);
    const collectionRate = totalFees > 0 ? Math.round((totalCollected / totalFees) * 1000) / 10 : 0;

    return NextResponse.json({
      total_students: totalStudents || 0,
      total_staff: totalStaff || 0,
      total_fees: totalFees,
      total_collected: totalCollected,
      total_pending: pendingAmount,
      total_overdue: totalOverdue,
      today_collected: todayCollected,
      monthly_collected: monthlyCollected,
      collection_rate_percentage: collectionRate,
      pending_verifications_count: pendingVerifications,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
