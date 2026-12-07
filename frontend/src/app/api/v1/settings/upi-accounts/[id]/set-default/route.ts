import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    await supabase.from("upi_accounts").update({ is_default: false }).neq("id", "");
    const { data, error } = await supabase
      .from("upi_accounts")
      .update({ is_default: true, is_active: true })
      .eq("id", id)
      .select()
      .single();
    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
