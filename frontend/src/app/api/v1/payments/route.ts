import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    let query = supabase
      .from("payments")
      .select("*, student_profiles(student_id, users(full_name)), receipts(receipt_number)")
      .eq("institute_id", user.institute_id)
      .order("payment_date", { ascending: false });

    if (user.role === "student") {
      if (!user.student_profile_id) return NextResponse.json([]);
      query = query.eq("student_id", user.student_profile_id);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 500 });
    }

    const formatted = (data || []).map((p: any) => {
      const rec = Array.isArray(p.receipts) ? p.receipts[0] : p.receipts;
      return {
        id: p.id,
        student_id: p.student_id,
        student_name: p.student_profiles?.users?.full_name || "Unknown",
        student_login_id: p.student_profiles?.student_id || "STU0001",
        amount: Number(p.amount || 0),
        payment_method: p.payment_method,
        transaction_ref: p.utr_number || p.transaction_ref || null,
        payment_date: p.payment_date,
        status: p.status === "completed" ? "verified" : p.status,
        receipt_number: rec?.receipt_number || null,
        notes: p.notes,
        created_at: p.created_at,
      };
    });

    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase, user } = auth;

    const { data: payment, error } = await supabase
      .from("payments")
      .insert({
        institute_id: user.institute_id,
        student_id: body.student_id,
        student_fee_id: body.student_fee_id || null,
        installment_id: body.installment_id || null,
        collected_by_user_id: user.id,
        amount: body.amount,
        payment_method: body.payment_method || "cash",
        utr_number: body.utr_number || null,
        status: body.payment_method === "upi" && !body.verified ? "pending_verification" : "completed",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 400 });
    }

    return NextResponse.json(payment, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
