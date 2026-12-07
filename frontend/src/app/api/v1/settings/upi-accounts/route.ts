import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("upi_accounts")
      .select("*")
      .order("is_default", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 503 });
    return NextResponse.json(data || []);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();
    if (body.is_default) {
      await supabase.from("upi_accounts").update({ is_default: false }).neq("id", "");
    }
    const { data, error } = await supabase
      .from("upi_accounts")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        account_holder_name: body.account_holder_name,
        upi_id: body.upi_id,
        display_name: body.display_name || body.account_holder_name,
        is_default: Boolean(body.is_default),
        is_active: body.is_active !== false,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
