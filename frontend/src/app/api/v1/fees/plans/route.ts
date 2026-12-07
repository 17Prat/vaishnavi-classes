import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    const { data, error } = await supabase
      .from("fee_structures")
      .select("*")
      .eq("institute_id", user.institute_id)
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 500 });

    const formatted = (data || []).map((f: any) => {
      const total = Number(f.total_amount || 0);
      return {
        id: f.id,
        name: f.name,
        description: f.description,
        admission_fee: 0,
        tuition_fee: total,
        examination_fee: 0,
        library_fee: 0,
        transport_fee: 0,
        custom_fee: 0,
        total_amount: total,
        installment_frequency: f.frequency || "quarterly",
        number_of_installments: f.frequency === "full" ? 1 : f.frequency === "monthly" ? 12 : 3,
        is_active: true,
        created_at: f.created_at,
      };
    });
    return NextResponse.json(formatted);
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const totalAmount =
      Number(body.admission_fee || 0) +
      Number(body.tuition_fee || 0) +
      Number(body.examination_fee || 0) +
      Number(body.library_fee || 0) +
      Number(body.transport_fee || 0) +
      Number(body.custom_fee || 0);

    const { supabase, user } = auth;
    const { data, error } = await supabase
      .from("fee_structures")
      .insert({
        institute_id: user.institute_id,
        name: body.name,
        total_amount: totalAmount,
        frequency: body.installment_frequency || "quarterly",
        description: body.description || null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(
      {
        ...data,
        admission_fee: Number(body.admission_fee || 0),
        tuition_fee: Number(body.tuition_fee || totalAmount),
        examination_fee: Number(body.examination_fee || 0),
        library_fee: Number(body.library_fee || 0),
        transport_fee: Number(body.transport_fee || 0),
        custom_fee: Number(body.custom_fee || 0),
        installment_frequency: data.frequency,
        number_of_installments: Number(body.number_of_installments || 3),
        is_active: true,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
