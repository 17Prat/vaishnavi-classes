import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("student_profiles")
      .select("*, users(full_name, email, phone, is_active, login_id), student_fees(*), enrollments(batch_id, batches(name, classes(name, courses(name))))")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 503 });
    }

    const formatted = (data || []).map((s: any) => {
      const feeRow = Array.isArray(s.student_fees) ? s.student_fees[0] : s.student_fees;
      const enr = Array.isArray(s.enrollments) ? s.enrollments[0] : s.enrollments;
      const totalFee = Number(feeRow?.final_payable || 0);
      const totalPaid = Number(feeRow?.paid_amount || 0);
      return {
        id: s.id,
        student_id: s.student_id,
        login_id: s.student_id,
        user_id: s.user_id,
        full_name: s.users?.full_name || "Unknown",
        email: s.users?.email || "",
        phone: s.users?.phone || "",
        guardian_name: s.guardian_name,
        guardian_phone: s.guardian_phone,
        admission_date: s.admission_date,
        status: s.status,
        is_active: s.users?.is_active ?? true,
        batch_id: enr?.batch_id || null,
        batch_name: enr?.batches?.name || null,
        class_name: enr?.batches?.classes?.name || null,
        course_name: enr?.batches?.classes?.courses?.name || null,
        total_fee: totalFee,
        total_paid: totalPaid,
        remaining_balance: Math.max(0, totalFee - totalPaid),
        created_at: s.created_at,
      };
    });

    return NextResponse.json(formatted);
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

    const { count } = await supabase
      .from("student_profiles")
      .select("id", { count: "exact", head: true });

    const nextNum = (count || 0) + 1;
    const studentId = body.student_id || `STU${String(nextNum).padStart(4, "0")}`;

    const { data: user, error: userErr } = await supabase
      .from("users")
      .insert({
        institute_id: body.institute_id || "inst-vaishnavi-01",
        login_id: studentId,
        hashed_password: body.password || "student123",
        role: "student",
        full_name: body.full_name,
        email: body.email || null,
        phone: body.phone || null,
      })
      .select()
      .single();

    if (userErr) {
      return NextResponse.json({ detail: userErr.message }, { status: 400 });
    }

    const { data: profile, error: profErr } = await supabase
      .from("student_profiles")
      .insert({
        user_id: user.id,
        institute_id: user.institute_id,
        student_id: studentId,
        guardian_name: body.guardian_name || null,
        guardian_phone: body.guardian_phone || null,
        address: body.address || null,
      })
      .select()
      .single();

    if (profErr) {
      return NextResponse.json({ detail: profErr.message }, { status: 400 });
    }

    // Handle Batch Enrollment if batch_id provided
    let batchName: string | null = null;
    if (body.batch_id) {
      let { data: ay } = await supabase
        .from("academic_years")
        .select("id")
        .eq("is_current", true)
        .limit(1)
        .maybeSingle();
      if (!ay) {
        const { data: createdAy } = await supabase
          .from("academic_years")
          .insert({
            institute_id: user.institute_id,
            name: "2026-2027",
            start_date: "2026-04-01",
            end_date: "2027-03-31",
            is_current: true,
          })
          .select()
          .single();
        ay = createdAy;
      }
      if (ay) {
        await supabase.from("enrollments").insert({
          student_id: profile.id,
          batch_id: body.batch_id,
          academic_year_id: ay.id,
          roll_number: studentId.replace("STU", "R-"),
          status: "active",
        });
      }
      const { data: batchRow } = await supabase
        .from("batches")
        .select("name")
        .eq("id", body.batch_id)
        .maybeSingle();
      batchName = batchRow?.name || null;
    }

    // Handle Fee Structure & Discount assignment
    let totalFee = 0;
    let origAmount = Number(body.original_fee_amount || 0);
    if (body.fee_plan_id) {
      const { data: plan } = await supabase
        .from("fee_structures")
        .select("*")
        .eq("id", body.fee_plan_id)
        .maybeSingle();
      if (plan && !origAmount) {
        origAmount = Number(plan.total_amount || 0);
      }
    }

    if (origAmount > 0 || body.fee_plan_id) {
      const discType = String(body.discount_type || "none").toLowerCase();
      const discVal = Number(body.discount_value || 0);
      let discAmt = Number(body.discount_amount || 0);
      if (discType === "percentage") {
        discAmt = Math.round(((origAmount * discVal) / 100) * 100) / 100;
      } else if (discType === "fixed") {
        discAmt = Math.min(discVal, origAmount);
      }
      totalFee = Math.max(0, origAmount - discAmt);

      const { data: feeRow } = await supabase
        .from("student_fees")
        .insert({
          institute_id: user.institute_id,
          student_id: profile.id,
          fee_structure_id: body.fee_plan_id || null,
          total_amount: origAmount,
          discount_amount: discAmt,
          final_payable: totalFee,
          paid_amount: 0,
          status: "pending",
        })
        .select()
        .single();

      if (feeRow && totalFee > 0) {
        const instCount = 3;
        const perInst = Math.round((totalFee / instCount) * 100) / 100;
        const today = new Date();
        for (let i = 1; i <= instCount; i++) {
          const d = new Date(today);
          d.setDate(10);
          d.setMonth(d.getMonth() + (i - 1));
          const amt = i === instCount ? Math.round((totalFee - perInst * (instCount - 1)) * 100) / 100 : perInst;
          await supabase.from("installments").insert({
            student_fee_id: feeRow.id,
            title: `Installment ${i}`,
            amount: amt,
            paid_amount: 0,
            due_date: d.toISOString().slice(0, 10),
            status: "pending",
          });
        }
      }
    }

    return NextResponse.json(
      {
        ...profile,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        total_fee: totalFee,
        total_paid: 0,
        remaining_balance: totalFee,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
