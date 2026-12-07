import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase, user } = auth;
    const studentProfileId =
      user.role === "student" ? user.student_profile_id : body.student_id || user.student_profile_id;

    if (!studentProfileId) {
      return NextResponse.json({ detail: "Student profile not found for this account" }, { status: 400 });
    }

    const amt = Number(body.amount || 0);
    const utr = String(body.transaction_ref || "").trim();
    if (amt <= 0 || !utr) {
      return NextResponse.json({ detail: "Valid amount and UTR reference number required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("payments")
      .insert({
        institute_id: user.institute_id,
        student_id: studentProfileId,
        amount: amt,
        payment_method: "upi",
        utr_number: utr,
        status: "pending_verification",
        notes: body.notes || null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json({ message: "UPI reference submitted for verification", payment: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
