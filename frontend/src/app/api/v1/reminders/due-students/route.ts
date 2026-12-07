import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase } = auth;
    const { data: installments, error } = await supabase
      .from("installments")
      .select("*, student_fees!inner(institute_id, student_id, student_profiles(id, student_id, guardian_phone, users(full_name, phone)))")
      .neq("status", "paid")
      .order("due_date", { ascending: true });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 500 });
    }

    const today = new Date().toISOString().slice(0, 10);
    const out = (installments || []).map((inst: any) => {
      const fee = inst.student_fees as any;
      const stu = fee?.student_profiles as any;
      const dueAmt = Number(inst.amount || 0);
      const paidAmt = Number(inst.paid_amount || 0);
      const pending = Math.max(0, dueAmt - paidAmt);
      const isOverdue = String(inst.due_date || "") < today;
      return {
        installment_id: inst.id,
        student_id: stu?.id || fee?.student_id,
        student_login_id: stu?.student_id || "STU",
        student_name: stu?.users?.full_name || "Student",
        phone: stu?.guardian_phone || stu?.users?.phone || "",
        installment_title: inst.title,
        due_date: inst.due_date,
        pending_amount: pending,
        status: isOverdue ? "overdue" : inst.status,
      };
    });

    return NextResponse.json(out);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
