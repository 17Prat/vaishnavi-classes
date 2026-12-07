import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const [{ data: inst }, { data: sett }] = await Promise.all([
      supabase.from("institutes").select("*").limit(1).maybeSingle(),
      supabase.from("institute_settings").select("*").limit(1).maybeSingle(),
    ]);
    if (!inst) {
      return NextResponse.json({ detail: "Institute not found" }, { status: 503 });
    }
    return NextResponse.json({
      name: inst.name,
      code: inst.code,
      email: inst.email,
      phone: inst.phone,
      address: inst.address,
      currency_symbol: inst.currency_symbol || "₹",
      upi_id: inst.upi_id || inst.upi_vpa,
      receipt_prefix: inst.receipt_prefix || "REC-2026-",
      signatory_name: sett?.signatory_name || "Director / Authorized Signatory",
      signatory_designation: sett?.signatory_designation || "Director & Head of Institute",
      signature_image_path: sett?.signature_image_path || null,
      signature_data_url: sett?.signature_image_path?.startsWith("data:") ? sett.signature_image_path : null,
      signature_enabled: sett?.signature_enabled ?? true,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}

export async function PUT(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();
    const { data: inst } = await supabase.from("institutes").select("*").limit(1).maybeSingle();
    if (!inst) return NextResponse.json({ detail: "Institute not found" }, { status: 404 });

    const { data: updated } = await supabase
      .from("institutes")
      .update({
        name: body.name ?? inst.name,
        code: body.code ?? inst.code,
        email: body.email ?? inst.email,
        phone: body.phone ?? inst.phone,
        address: body.address ?? inst.address,
        currency_symbol: body.currency_symbol ?? inst.currency_symbol,
        receipt_prefix: body.receipt_prefix ?? inst.receipt_prefix,
      })
      .eq("id", inst.id)
      .select()
      .single();

    return NextResponse.json(updated || inst);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
