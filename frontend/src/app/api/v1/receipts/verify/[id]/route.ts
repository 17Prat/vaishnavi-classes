import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { data: receipt } = await supabase
      .from("receipts")
      .select("*, payments(payment_date, payment_method, status, student_id), institutes(name)")
      .eq("receipt_number", id)
      .maybeSingle();

    if (!receipt) {
      return NextResponse.json({ is_valid: false, message: "Receipt not found in database" }, { status: 404 });
    }

    const payment = receipt.payments as any;
    let balanceAfter = Number(receipt.balance_after || 0);
    if (!balanceAfter && payment?.student_id) {
      const { data: feeRow } = await supabase
        .from("student_fees")
        .select("final_payable, paid_amount")
        .eq("student_id", payment.student_id)
        .limit(1)
        .maybeSingle();
      if (feeRow) {
        balanceAfter = Math.max(0, Number(feeRow.final_payable || 0) - Number(feeRow.paid_amount || 0));
      }
    }

    let signatoryName = receipt.signatory_name || "Director / Authorized Signatory";
    let signatoryDesignation = receipt.signatory_designation || "Authorized Signatory";
    let signatureDataUrl = receipt.signature_image_path || null;

    if (!signatureDataUrl) {
      const { data: sett } = await supabase
        .from("institute_settings")
        .select("signatory_name, signatory_designation, signature_image_path, signature_enabled")
        .eq("institute_id", receipt.institute_id)
        .maybeSingle();
      if (sett) {
        signatoryName = sett.signatory_name || signatoryName;
        signatoryDesignation = sett.signatory_designation || signatoryDesignation;
        signatureDataUrl = sett.signature_enabled ? sett.signature_image_path : null;
      }
    }

    return NextResponse.json({
      is_valid: payment?.status !== "reversed",
      receipt_number: receipt.receipt_number,
      institute_name: (receipt.institutes as any)?.name || "Vaishnavi Classes",
      student_name: receipt.student_name,
      student_id: receipt.student_login_id,
      amount_paid: Number(receipt.amount || 0),
      balance_after: balanceAfter,
      payment_date: payment?.payment_date
        ? String(payment.payment_date).slice(0, 10)
        : String(receipt.generated_at).slice(0, 10),
      payment_method: receipt.payment_method || payment?.payment_method || "cash",
      signatory_name: signatoryName,
      signatory_designation: signatoryDesignation,
      signature_data_url: signatureDataUrl,
      verified_at: new Date(receipt.generated_at).toUTCString(),
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
