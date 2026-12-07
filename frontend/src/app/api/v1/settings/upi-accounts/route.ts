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
    const { data: accounts, error } = await supabase
      .from("upi_accounts")
      .select("*")
      .eq("institute_id", auth.user.institute_id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(accounts) && accounts.length > 0) {
      return NextResponse.json(accounts);
    }

    const { data: inst } = await supabase
      .from("institutes")
      .select("id, name, upi_vpa, created_at")
      .eq("id", auth.user.institute_id)
      .maybeSingle();

    if (!inst) return NextResponse.json([]);

    return NextResponse.json([
      {
        id: "upi-default-01",
        institute_id: inst.id,
        account_holder_name: inst.name || "Vaishnavi Classes",
        upi_id: inst.upi_vpa || "vaishnaviclasses@upi",
        display_name: "Primary Institute UPI",
        is_default: true,
        is_active: true,
        created_at: inst.created_at || new Date().toISOString(),
      },
    ]);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const upiId = (body.upi_id || "").trim();
    if (!upiId) {
      return NextResponse.json({ detail: "UPI ID is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const isDefault = Boolean(body.is_default);

    if (isDefault) {
      await supabase
        .from("upi_accounts")
        .update({ is_default: false })
        .eq("institute_id", auth.user.institute_id);

      await supabase
        .from("institutes")
        .update({ upi_vpa: upiId })
        .eq("id", auth.user.institute_id);
    }

    const { data: created, error } = await supabase
      .from("upi_accounts")
      .insert({
        id: `upi-${Date.now()}`,
        institute_id: auth.user.institute_id,
        account_holder_name: (body.account_holder_name || "Vaishnavi Classes").trim(),
        upi_id: upiId,
        display_name: (body.display_name || body.account_holder_name || "Institute UPI").trim(),
        is_default: isDefault,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      // If upi_accounts table is not yet created, persist primary UPI on institutes table cleanly
      await supabase
        .from("institutes")
        .update({ upi_vpa: upiId })
        .eq("id", auth.user.institute_id);

      return NextResponse.json(
        {
          id: "upi-default-01",
          institute_id: auth.user.institute_id,
          account_holder_name: (body.account_holder_name || "Vaishnavi Classes").trim(),
          upi_id: upiId,
          display_name: (body.display_name || body.account_holder_name || "Primary Institute UPI").trim(),
          is_default: true,
          is_active: true,
          created_at: new Date().toISOString(),
        },
        { status: 201 }
      );
    }

    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
