import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase } = auth;
    const today = new Date().toISOString().slice(0, 10);

    const { data: installments, error } = await supabase
      .from("installments")
      .select("*, student_fees!inner(institute_id, student_id, student_profiles(id, student_id, guardian_phone, users(full_name, phone)))")
      .neq("status", "paid")
      .lt("due_date", today)
      .order("due_date", { ascending: true });

    if (error) return NextResponse.json({ detail: error.message }, { status: 500 });

    const nowMs = Date.now();
    const out = (installments || [])
      .filter((inst: any) => (inst.student_fees as any)?.institute_id === auth.user.institute_id)
      .map((inst: any) => {
        const fee = inst.student_fees as any;
        const stu = fee?.student_profiles as any;
        const overdueAmt = Math.max(0, Number(inst.amount || 0) - Number(inst.paid_amount || 0));
        const dueMs = new Date(inst.due_date).getTime();
        const daysOverdue = Math.max(1, Math.floor((nowMs - dueMs) / (1000 * 60 * 60 * 24)));
        return {
          student_profile_id: stu?.id || fee?.student_id,
          student_login_id: stu?.student_id || "STU",
          student_name: stu?.users?.full_name || "Student",
          guardian_phone: stu?.guardian_phone || "",
          student_phone: stu?.users?.phone || "",
          due_date: inst.due_date,
          overdue_amount: overdueAmt,
          days_overdue: daysOverdue,
          batch_name: "Enrolled Batch",
          course_name: "Vaishnavi Classes",
        };
      });

    return NextResponse.json(out);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
