import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    let query = supabase
      .from("receipts")
      .select("*")
      .eq("institute_id", user.institute_id)
      .order("generated_at", { ascending: false });

    if (user.role === "student") {
      query = query.eq("student_login_id", user.login_id);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 500 });
    }

    const formatted = (data || []).map((r: any) => ({
      id: r.id,
      payment_id: r.payment_id,
      receipt_number: r.receipt_number,
      amount_paid: Number(r.amount || r.amount_paid || 0),
      balance_after: Number(r.balance_after || 0),
      qr_code_data: r.qr_code_data,
      pdf_url: `/verify-receipt/${r.receipt_number}`,
      generated_at: r.generated_at,
      student_name: r.student_name || "Student",
      student_id: r.student_login_id || "STU0001",
      payment_method: r.payment_method || "cash",
      institute_name: "Vaishnavi Classes",
    }));

    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ detail: err?.message }, { status: 500 });
  }
}
