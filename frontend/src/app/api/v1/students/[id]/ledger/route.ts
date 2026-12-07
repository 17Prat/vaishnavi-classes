import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { data: student } = await supabase
      .from("student_profiles")
      .select("*, users(full_name)")
      .eq("id", id)
      .single();

    if (!student) {
      return NextResponse.json({ detail: "Student not found" }, { status: 404 });
    }

    const { data: asgn } = await supabase
      .from("student_fee_assignments")
      .select("*, fee_plans(*), installments(*)")
      .eq("student_id", id)
      .limit(1)
      .maybeSingle();

    if (!asgn) {
      return NextResponse.json({ detail: "No fee assignment found" }, { status: 404 });
    }

    const plan = asgn.fee_plans as any;
    const installments = (asgn.installments || []).sort(
      (a: any, b: any) => a.installment_number - b.installment_number
    );

    return NextResponse.json({
      assignment_id: asgn.id,
      student_id: student.id,
      student_name: (student.users as any)?.full_name || "Student",
      login_id: student.student_id,
      fee_plan_name: plan?.name || "Standard Fee Plan",
      base_amount: Number(asgn.base_amount || 0),
      original_fee_amount: Number(asgn.original_fee_amount || asgn.base_amount || 0),
      admission_fee: Number(plan?.admission_fee || 0),
      tuition_fee: Number(plan?.tuition_fee || 0),
      examination_fee: Number(plan?.examination_fee || 0),
      library_fee: Number(plan?.library_fee || 0),
      transport_fee: Number(plan?.transport_fee || 0),
      custom_fee: Number(plan?.custom_fee || 0),
      discount_type: asgn.discount_type || "none",
      discount_value: Number(asgn.discount_value || 0),
      discount_amount: Number(asgn.discount_amount || 0),
      discount_reason: asgn.discount_reason,
      scholarship_amount: Number(asgn.scholarship_amount || 0),
      net_payable: Number(asgn.net_payable || 0),
      total_paid: Number(asgn.total_paid || 0),
      remaining_balance: Number(asgn.remaining_balance || 0),
      status: asgn.status || "pending",
      installments: installments.map((inst: any) => ({
        id: inst.id,
        installment_number: inst.installment_number,
        title: inst.title,
        due_amount: Number(inst.due_amount || 0),
        paid_amount: Number(inst.paid_amount || 0),
        balance_amount: Math.max(0, Number(inst.due_amount || 0) - Number(inst.paid_amount || 0)),
        due_date: inst.due_date,
        status: inst.status,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
