import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("receipts")
      .select("*")
      .order("generated_at", { ascending: false });

    if (error) {
      console.error("Receipts fetch error:", error.message);
      return NextResponse.json([], { status: 200 });
    }

    return NextResponse.json(data || []);
  } catch (err: any) {
    console.error("Receipts route error:", err?.message);
    return NextResponse.json([], { status: 200 });
  }
}
