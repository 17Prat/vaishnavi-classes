import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("batches")
      .select("*, classes(name, courses(name))")
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ detail: error.message }, { status: 503 });
    const formatted = (data || []).map((b: any) => ({
      ...b,
      class_name: b.classes?.name || "General",
      course_name: b.classes?.courses?.name || "Vaishnavi Classes",
    }));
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

    let targetClassId = body.class_id;
    // Ensure a valid class_id exists in Supabase
    if (targetClassId) {
      const { data: existingCls } = await supabase
        .from("classes")
        .select("id")
        .eq("id", targetClassId)
        .maybeSingle();
      if (!existingCls) {
        // Maybe course_id was passed
        const { data: clsByCourse } = await supabase
          .from("classes")
          .select("id")
          .eq("course_id", targetClassId)
          .limit(1)
          .maybeSingle();
        if (clsByCourse) {
          targetClassId = clsByCourse.id;
        } else {
          targetClassId = "";
        }
      }
    }

    if (!targetClassId) {
      const { data: firstCls } = await supabase.from("classes").select("id").limit(1).maybeSingle();
      if (firstCls) {
        targetClassId = firstCls.id;
      } else {
        // Ensure a default course & class exist
        let { data: firstCourse } = await supabase.from("courses").select("id").limit(1).maybeSingle();
        if (!firstCourse) {
          const { data: createdCourse } = await supabase
            .from("courses")
            .insert({
              institute_id: "inst-vaishnavi-01",
              name: "General Coaching Program",
              code: "GEN-01",
              description: "Default Coaching Course",
              duration_months: 12,
            })
            .select()
            .single();
          firstCourse = createdCourse;
        }
        const { data: createdClass } = await supabase
          .from("classes")
          .insert({
            course_id: firstCourse!.id,
            name: "Standard Batch Section",
            code: "STD-SEC",
          })
          .select()
          .single();
        targetClassId = createdClass!.id;
      }
    }

    const { data, error } = await supabase
      .from("batches")
      .insert({
        class_id: targetClassId,
        academic_year_id: body.academic_year_id || null,
        name: body.name,
        code: body.code || body.name?.slice(0, 6).toUpperCase(),
        subject: body.subject || null,
        start_time: body.start_time || null,
        end_time: body.end_time || null,
        batch_days: body.batch_days || "Mon - Sat",
        max_capacity: body.max_capacity || 60,
        assigned_staff_name: body.assigned_staff_name || null,
        description: body.description || null,
        status: body.status || "active",
      })
      .select()
      .single();

    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
