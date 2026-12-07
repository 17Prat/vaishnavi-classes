import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data: inst } = await supabase.from("institutes").select("*").limit(1).maybeSingle();
    if (!inst) return NextResponse.json({ detail: "Institute not found" }, { status: 503 });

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
    const { data: inst } = await supabase.from("institutes").select("*").limit(1).maybeSingle();
    if (!inst) return NextResponse.json({ detail: "Institute not found" }, { status: 503 });

    if (body.is_default || body.upi_id) {
      await supabase
        .from("institutes")
        .update({ upi_vpa: body.upi_id })
        .eq("id", inst.id);
    }

    return NextResponse.json(
      {
        id: `upi-${Date.now()}`,
        institute_id: inst.id,
        account_holder_name: body.account_holder_name || inst.name,
        upi_id: body.upi_id,
        display_name: body.display_name || body.account_holder_name,
        is_default: true,
        is_active: true,
        created_at: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
