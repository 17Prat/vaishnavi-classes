import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const body = await req.json();
    const { supabase } = auth;
    const { data, error } = await supabase
      .from("batches")
      .update({
        name: body.name,
        code: body.code,
        max_capacity: body.max_capacity,
        start_time: body.start_time,
        end_time: body.end_time,
        batch_days: body.batch_days,
        subject: body.subject,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { id } = await params;
    const { supabase } = auth;
    const { error } = await supabase.from("batches").delete().eq("id", id);
    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json({ message: "Batch deleted", id });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
