import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("institute_id", user.institute_id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 503 });
    }

    return NextResponse.json(data || []);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 503 });
  }
}
