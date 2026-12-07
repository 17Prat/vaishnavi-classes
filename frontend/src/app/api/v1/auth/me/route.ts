import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function GET(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req);
  if (errorResponse || !auth) return errorResponse!;

  const { user, supabase } = auth;
  const { data: fullUser } = await supabase
    .from("users")
    .select("*, institutes(name)")
    .eq("id", user.id)
    .maybeSingle();

  let permissions: Record<string, boolean> = {};
  if (user.role === "staff" && user.staff_profile_id) {
    const { data: perms } = await supabase
      .from("staff_permissions")
      .select("*")
      .eq("staff_profile_id", user.staff_profile_id)
      .maybeSingle();
    if (perms) permissions = perms as any;
  }

  return NextResponse.json({
    id: user.id,
    institute_id: user.institute_id,
    login_id: user.login_id,
    role: user.role,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    avatar_url: fullUser?.avatar_url || null,
    is_active: fullUser?.is_active ?? true,
    must_change_password: fullUser?.must_change_password ?? false,
    permissions,
    student_profile_id: user.student_profile_id,
    staff_profile_id: user.staff_profile_id,
    institute_name: (fullUser?.institutes as any)?.name || "Vaishnavi Classes",
  });
}
