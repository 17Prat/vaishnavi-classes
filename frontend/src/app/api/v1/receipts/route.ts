import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("receipts")
      .select("*")
      .order("generated_at", { ascending: false });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 503 });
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
    return NextResponse.json({ detail: err?.message }, { status: 503 });
  }
}
