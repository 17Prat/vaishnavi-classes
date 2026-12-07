import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const { supabase, user } = auth;

    // Enforce strict student ownership check
    if (user.role === "student" && user.student_profile_id !== id) {
      return NextResponse.json({ detail: "Forbidden: cannot view another student's fee ledger" }, { status: 403 });
    }

    const { data: student } = await supabase
      .from("student_profiles")
      .select("*, users(full_name)")
      .eq("id", id)
      .eq("institute_id", user.institute_id)
      .maybeSingle();

    if (!student) {
      return NextResponse.json({ detail: "Student not found" }, { status: 404 });
    }

    const { data: feeRow } = await supabase
      .from("student_fees")
      .select("*, fee_structures(*), installments(*)")
      .eq("student_id", id)
      .limit(1)
      .maybeSingle();

    if (!feeRow) {
      return NextResponse.json({
        assignment_id: null,
        student_id: student.id,
        student_name: (student.users as any)?.full_name || "Student",
        login_id: student.student_id,
        fee_plan_name: "No Fee Plan Assigned",
        base_amount: 0,
        original_fee_amount: 0,
        admission_fee: 0,
        tuition_fee: 0,
        examination_fee: 0,
        library_fee: 0,
        transport_fee: 0,
        custom_fee: 0,
        discount_type: "none",
        discount_value: 0,
        discount_amount: 0,
        discount_reason: null,
        scholarship_amount: 0,
        net_payable: 0,
        total_paid: 0,
        remaining_balance: 0,
        status: "unassigned",
        installments: [],
      });
    }

    const plan = feeRow.fee_structures as any;
    const installments = (feeRow.installments || []).sort((a: any, b: any) =>
      String(a.due_date).localeCompare(String(b.due_date))
    );

    const orig = Number(feeRow.original_fee_amount || feeRow.total_amount || 0);
    const disc = Number(feeRow.discount_amount || 0);
    const net = Number(feeRow.final_payable || Math.max(0, orig - disc));
    const paid = Number(feeRow.paid_amount || 0);

    return NextResponse.json({
      assignment_id: feeRow.id,
      student_id: student.id,
      student_name: (student.users as any)?.full_name || "Student",
      login_id: student.student_id,
      fee_plan_name: plan?.name || "Standard Fee Plan",
      base_amount: orig,
      original_fee_amount: orig,
      admission_fee: 0,
      tuition_fee: orig,
      examination_fee: 0,
      library_fee: 0,
      transport_fee: 0,
      custom_fee: 0,
      discount_type: feeRow.discount_type || (disc > 0 ? "fixed" : "none"),
      discount_value: Number(feeRow.discount_value || disc),
      discount_amount: disc,
      discount_reason: feeRow.discount_reason || (disc > 0 ? "Applied Concession" : null),
      scholarship_amount: 0,
      net_payable: net,
      total_paid: paid,
      remaining_balance: Math.max(0, net - paid),
      status: feeRow.status || "pending",
      installments: installments.map((inst: any, idx: number) => ({
        id: inst.id,
        installment_number: idx + 1,
        title: inst.title,
        due_amount: Number(inst.amount || 0),
        paid_amount: Number(inst.paid_amount || 0),
        balance_amount: Math.max(0, Number(inst.amount || 0) - Number(inst.paid_amount || 0)),
        due_date: inst.due_date,
        status: inst.status,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
