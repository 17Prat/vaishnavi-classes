import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { hashPassword } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ detail: "Database not configured" }, { status: 503 });
  }
  try {
    const body = await req.json();
    const query = String(body.login_id_or_phone || "").trim();
    const newPassword = body.new_password ? String(body.new_password) : null;

    if (!query) {
      return NextResponse.json({ detail: "Login ID or mobile number is required." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    let { data: user } = await supabase
      .from("users")
      .select("id, login_id, full_name, role")
      .eq("login_id", query.toUpperCase())
      .maybeSingle();

    if (!user) {
      const digits = query.replace(/\D/g, "");
      if (digits.length >= 10) {
        const { data: byPhone } = await supabase
          .from("users")
          .select("id, login_id, full_name, role")
          .ilike("phone", `%${digits.slice(-10)}%`)
          .limit(1)
          .maybeSingle();
        user = byPhone;
      }
    }

    if (!user) {
      return NextResponse.json(
        { detail: "No account found matching that Login ID or Mobile Number." },
        { status: 404 }
      );
    }

    // Security check: admin password resets cannot be done unauthenticated via forgot-password
    if (user.role === "admin" && newPassword) {
      return NextResponse.json(
        { detail: "Admin password reset requires authorized administrative console access." },
        { status: 403 }
      );
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json({ detail: "New password must be at least 6 characters." }, { status: 400 });
      }
      await supabase
        .from("users")
        .update({
          hashed_password: hashPassword(newPassword),
          must_change_password: false,
        })
        .eq("id", user.id);

      return NextResponse.json({
        message: `Password for ${user.login_id} has been reset successfully!`,
        login_id: user.login_id,
        reset: true,
      });
    }

    return NextResponse.json({
      message: `Account verified for ${user.full_name} (${user.login_id}).`,
      login_id: user.login_id,
      reset: false,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message || "Error resetting password" }, { status: 500 });
  }
}
