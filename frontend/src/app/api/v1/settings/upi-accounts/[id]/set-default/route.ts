import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    await supabase
      .from("upi_accounts")
      .update({ is_default: false })
      .eq("institute_id", auth.user.institute_id);

    const { data, error } = await supabase
      .from("upi_accounts")
      .update({ is_default: true, is_active: true })
      .eq("id", id)
      .eq("institute_id", auth.user.institute_id)
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });

    if (data?.upi_id) {
      await supabase
        .from("institutes")
        .update({ upi_vpa: data.upi_id })
        .eq("id", auth.user.institute_id);
    }

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
