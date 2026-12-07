import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data: sett, error } = await supabase.from("institute_settings").select("*").limit(1).maybeSingle();
    if (error || !sett) return NextResponse.json({ detail: error?.message || "Not found" }, { status: 503 });
    return NextResponse.json({
      signatory_name: sett.signatory_name || "Director / Authorized Signatory",
      signatory_designation: sett.signatory_designation || "Director & Head of Institute",
      signature_image_path: sett.signature_image_path || null,
      signature_data_url: sett.signature_image_path?.startsWith("data:") ? sett.signature_image_path : null,
      signature_enabled: sett.signature_enabled ?? true,
      signature_version: sett.signature_version || 1,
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
    const { data: sett } = await supabase.from("institute_settings").select("*").limit(1).maybeSingle();
    if (!sett) return NextResponse.json({ detail: "Settings not found" }, { status: 503 });

    const { data: updated, error } = await supabase
      .from("institute_settings")
      .update({
        signatory_name: body.signatory_name ?? sett.signatory_name,
        signatory_designation: body.signatory_designation ?? sett.signatory_designation,
        signature_enabled: body.signature_enabled ?? sett.signature_enabled,
        signature_image_path: body.signature_data_url ?? body.signature_image_path ?? sett.signature_image_path,
        signature_version: (sett.signature_version || 1) + 1,
      })
      .eq("id", sett.id)
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(updated);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
