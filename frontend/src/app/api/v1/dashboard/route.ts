import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const supabase = getSupabaseAdmin();

    const [
      { count: totalStudents },
      { count: totalStaff },
      { data: payments },
      { data: studentFees },
    ] = await Promise.all([
      supabase.from("student_profiles").select("*", { count: "exact", head: true }).eq("institute_id", auth.user.institute_id),
      supabase.from("staff_profiles").select("*", { count: "exact", head: true }).eq("institute_id", auth.user.institute_id),
      supabase.from("payments").select("amount, status, payment_method, payment_date").eq("institute_id", auth.user.institute_id),
      supabase.from("student_fees").select("final_payable, paid_amount").eq("institute_id", auth.user.institute_id),
    ]);

    const totalCollected = (payments || [])
      .filter((p: any) => p.status === "completed")
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

    const totalFees = (studentFees || []).reduce(
      (sum: number, f: any) => sum + Number(f.final_payable || 0),
      0
    );

    const pendingAmount = Math.max(0, totalFees - totalCollected);

    return NextResponse.json({
      total_students: totalStudents || 0,
      total_staff: totalStaff || 0,
      total_fees: totalFees,
      collected_amount: totalCollected,
      pending_amount: pendingAmount,
      overdue_amount: 0,
      recent_payments: (payments || []).slice(0, 10),
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
