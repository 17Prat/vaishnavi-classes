import { NextRequest, NextResponse } from "next/server";
import { generateNextSequentialCode, hashPassword, requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const { supabase, user } = auth;
    let query = supabase
      .from("student_profiles")
      .select("*, users(full_name, email, phone, is_active, login_id), student_fees(*), enrollments(batch_id, batches(name, classes(name, courses(name))))")
      .eq("institute_id", user.institute_id)
      .order("created_at", { ascending: false });

    // Strict student data isolation: students can only read their own record
    if (user.role === "student") {
      query = query.eq("user_id", user.id);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ detail: error.message }, { status: 500 });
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
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase } = auth;

    const requestedLoginId = String(body.custom_login_id || body.student_id || "").trim();
    let studentId = "";
    if (requestedLoginId) {
      if (requestedLoginId.length < 3 || !/^[a-zA-Z0-9._@-]+$/.test(requestedLoginId)) {
        return NextResponse.json(
          { detail: "Custom User ID must be at least 3 characters (letters, numbers, ., _, -, @)." },
          { status: 400 }
        );
      }
      const { data: dupUser } = await supabase
        .from("users")
        .select("id")
        .ilike("login_id", requestedLoginId)
        .maybeSingle();
      if (dupUser) {
        return NextResponse.json(
          { detail: `User ID "${requestedLoginId}" is already taken. Choose another.` },
          { status: 409 }
        );
      }
      studentId = requestedLoginId;
    } else {
      studentId = await generateNextSequentialCode(supabase, "users", "login_id", "STU");
    }
    const initialPassword = String(body.custom_password || body.password || "student123");

    const { data: user, error: userErr } = await supabase
      .from("users")
      .insert({
        institute_id: auth.user.institute_id,
        login_id: studentId,
        hashed_password: hashPassword(initialPassword),
        role: "student",
        full_name: body.full_name,
        email: body.email || null,
        phone: body.phone || null,
        is_active: true,
        must_change_password: true,
      })
      .select()
      .single();

    if (userErr || !user) {
      return NextResponse.json({ detail: userErr?.message || "Failed to create user" }, { status: 400 });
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

    if (profErr || !profile) {
      return NextResponse.json({ detail: profErr?.message || "Failed to create profile" }, { status: 400 });
    }

    // Handle Batch Enrollment if batch_id provided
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
    }

    // Handle Fee Structure & Authoritative Server-Side Discount Calculation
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
      const discVal = Math.max(0, Number(body.discount_value || 0));
      let discAmt = Math.max(0, Number(body.discount_amount || 0));
      if (discType === "percentage") {
        const cappedPct = Math.min(discVal, 100);
        discAmt = Math.round(((origAmount * cappedPct) / 100) * 100) / 100;
      } else if (discType === "fixed") {
        discAmt = Math.min(discVal, origAmount);
      } else {
        discAmt = 0;
      }
      totalFee = Math.max(0, Math.round((origAmount - discAmt) * 100) / 100);

      // Insert core fields + optional discount metadata if migration v2 applied
      const feeInsert: Record<string, any> = {
        institute_id: user.institute_id,
        student_id: profile.id,
        fee_structure_id: body.fee_plan_id || null,
        total_amount: origAmount,
        discount_amount: discAmt,
        final_payable: totalFee,
        paid_amount: 0,
        status: "pending",
      };
      let { data: feeRow, error: feeErr } = await supabase
        .from("student_fees")
        .insert({
          ...feeInsert,
          original_fee_amount: origAmount,
          discount_type: discType,
          discount_value: discVal,
          discount_reason: body.discount_reason || null,
        })
        .select()
        .single();

      if (feeErr) {
        // Fallback if optional v2 columns haven't been migrated yet
        const retry = await supabase.from("student_fees").insert(feeInsert).select().single();
        feeRow = retry.data;
      }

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
        login_id: user.login_id,
        initial_password: initialPassword,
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
