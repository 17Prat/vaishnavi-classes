import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth-server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("courses")
      .select("id, institute_id, name, code, description, duration_months, created_at")
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 500 });
    return NextResponse.json(data || []);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase, user } = auth;
    const { data, error } = await supabase
      .from("courses")
      .insert({
        institute_id: user.institute_id,
        name: body.name,
        code: body.code || body.name?.slice(0, 6).toUpperCase(),
        description: body.description || null,
        duration_months: body.duration_months || 12,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });

    // Create default class section for immediate batch creation
    await supabase.from("classes").insert({
      course_id: data.id,
      name: `${data.name} (Main)`,
      code: `${data.code}-SEC`,
    });

    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
