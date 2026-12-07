import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const supabase = getSupabaseAdmin();
    const { data: sett, error } = await supabase
      .from("institute_settings")
      .select("*")
      .eq("institute_id", auth.user.institute_id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({
        signatory_name: "Director / Authorized Signatory",
        signatory_designation: "Director & Head of Institute",
        signature_image_path: null,
        signature_data_url: null,
        signature_enabled: true,
        signature_version: 1,
      });
    }

    const sigPath = sett?.signature_image_path || null;
    return NextResponse.json({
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
    const { data: sett, error: fetchErr } = await supabase
      .from("institute_settings")
      .select("*")
      .eq("institute_id", auth.user.institute_id)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json(
        { detail: "institute_settings table is missing. Please run supabase_migration_v2.sql in Supabase SQL Editor." },
        { status: 503 }
      );
    }

    const nextSigPath =
      body.signature_data_url !== undefined
        ? body.signature_data_url
        : body.signature_image_path !== undefined
        ? body.signature_image_path
        : sett?.signature_image_path ?? null;

    if (!sett) {
      const { data: inserted, error: insErr } = await supabase
        .from("institute_settings")
        .insert({
          id: `sett-${Date.now()}`,
          institute_id: auth.user.institute_id,
          signatory_name: body.signatory_name || "Director / Authorized Signatory",
          signatory_designation: body.signatory_designation || "Director & Head of Institute",
          signature_enabled: body.signature_enabled ?? true,
          signature_image_path: nextSigPath,
          signature_version: 1,
        })
        .select()
        .single();
      if (insErr) return NextResponse.json({ detail: insErr.message }, { status: 400 });
      return NextResponse.json({
        ...inserted,
        signature_data_url: inserted.signature_image_path?.startsWith("data:") ? inserted.signature_image_path : null,
      });
    }

    const { data: updated, error } = await supabase
      .from("institute_settings")
      .update({
        signatory_name: body.signatory_name ?? sett.signatory_name,
        signatory_designation: body.signatory_designation ?? sett.signatory_designation,
        signature_enabled: body.signature_enabled ?? sett.signature_enabled,
        signature_image_path: nextSigPath,
        signature_version: (sett.signature_version || 1) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", sett.id)
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json({
      ...updated,
      signature_data_url: updated.signature_image_path?.startsWith("data:") ? updated.signature_image_path : null,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
