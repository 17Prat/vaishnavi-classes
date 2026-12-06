import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST() {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "ok" });
  }
}
