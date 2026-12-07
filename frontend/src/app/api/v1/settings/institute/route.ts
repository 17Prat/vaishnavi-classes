import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const supabase = getSupabaseAdmin();
    const { data: inst } = await supabase
      .from("institutes")
      .select("*")
      .eq("id", auth.user.institute_id)
      .maybeSingle();

    if (!inst) {
      return NextResponse.json({ detail: "Institute not found" }, { status: 404 });
    }

    const { data: sett } = await supabase
      .from("institute_settings")
      .select("*")
      .eq("institute_id", auth.user.institute_id)
      .maybeSingle();

    const sigPath = sett?.signature_image_path || null;
    return NextResponse.json({
      name: inst.name,
      code: inst.code,
      email: inst.email,
      phone: inst.phone,
      address: inst.address,
      currency_symbol: sett?.currency_symbol || "₹",
      upi_id: inst.upi_vpa || "vaishnaviclasses@upi",
      receipt_prefix: sett?.receipt_prefix || "REC-2026-",
      signatory_name: sett?.signatory_name || "Director / Authorized Signatory",
      signatory_designation: sett?.signatory_designation || "Director & Head of Institute",
      signature_image_path: sigPath,
      signature_data_url: sigPath && sigPath.startsWith("data:") ? sigPath : null,
      signature_enabled: sett?.signature_enabled ?? true,
      signature_version: sett?.signature_version || 1,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();
    const { data: inst } = await supabase
      .from("institutes")
      .select("*")
      .eq("id", auth.user.institute_id)
      .maybeSingle();

    if (!inst) return NextResponse.json({ detail: "Institute not found" }, { status: 404 });

    const { data: updated, error } = await supabase
      .from("institutes")
      .update({
        name: body.name ?? inst.name,
        code: body.code ?? inst.code,
        email: body.email ?? inst.email,
        phone: body.phone ?? inst.phone,
        address: body.address ?? inst.address,
        upi_vpa: body.upi_id ?? inst.upi_vpa,
      })
      .eq("id", inst.id)
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });

    const { data: existingSett } = await supabase
      .from("institute_settings")
      .select("id")
      .eq("institute_id", auth.user.institute_id)
      .maybeSingle();

    if (existingSett) {
      await supabase
        .from("institute_settings")
        .update({
          ...(body.receipt_prefix !== undefined ? { receipt_prefix: body.receipt_prefix } : {}),
          ...(body.currency_symbol !== undefined ? { currency_symbol: body.currency_symbol } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingSett.id);
    }

    return NextResponse.json({
      ...(updated || inst),
      upi_id: (updated || inst).upi_vpa || "vaishnaviclasses@upi",
      receipt_prefix: body.receipt_prefix || "REC-2026-",
      currency_symbol: body.currency_symbol || "₹",
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
