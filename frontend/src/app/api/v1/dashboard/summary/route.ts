import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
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
      supabase.from("payments").select("amount, status"),
      supabase.from("student_fees").select("final_payable"),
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
    });
  } catch {
    return NextResponse.json({
      total_students: 0,
      total_staff: 0,
      total_fees: 0,
      collected_amount: 0,
      pending_amount: 0,
      overdue_amount: 0,
    });
  }
}
