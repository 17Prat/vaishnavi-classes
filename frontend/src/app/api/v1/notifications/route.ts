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

    // Gracefully return empty list if v2 migration hasn't created notifications table yet
    if (error) {
      return NextResponse.json([]);
    }

    return NextResponse.json(data || []);
  } catch {
    return NextResponse.json([]);
  }
}
