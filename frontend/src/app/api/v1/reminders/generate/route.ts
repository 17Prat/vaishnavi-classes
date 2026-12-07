import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await requireAuth(req, ["admin", "staff"]);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const { supabase } = auth;

    const { data: stu } = await supabase
      .from("student_profiles")
      .select("*, users(full_name, phone)")
      .eq("id", body.student_id)
      .maybeSingle();

    const studentName = (stu?.users as any)?.full_name || "Student";
    const phone = body.recipient_phone || stu?.guardian_phone || (stu?.users as any)?.phone || "";
    const amount = body.custom_amount || "due installment";
    const dueDate = body.custom_due_date || "upcoming due date";

    const { data: inst } = await supabase
      .from("institutes")
      .select("name, upi_vpa")
      .eq("id", auth.user.institute_id)
      .maybeSingle();

    const instName = inst?.name || "Vaishnavi Classes";
    const upiVpa = inst?.upi_vpa || "vaishnaviclasses@upi";

    const tmpl = body.template_type || "upcoming_fee";
    let messageText = body.custom_message || "";
    if (!messageText) {
      if (tmpl === "payment_confirmation") {
        messageText = `🏛️ *${instName.toUpperCase()}*\n✅ *PAYMENT CONFIRMED*\n\nDear Parent of *${studentName}*,\nWe have received your fee payment. Thank you for choosing *${instName}*!`;
      } else if (tmpl === "overdue_fee") {
        messageText = `🏛️ *${instName.toUpperCase()}*\n⚠️ *OVERDUE FEE REMINDER*\n\nDear Parent of *${studentName}*,\nYour fee installment (${amount}) due on ${dueDate} is pending. Kindly pay via UPI: \`${upiVpa}\`.`;
      } else {
        messageText = `🏛️ *${instName.toUpperCase()}*\n📢 *FEE REMINDER*\n\nDear Parent of *${studentName}*,\nYour fee installment (${amount}) is due on ${dueDate}. Pay conveniently via UPI: \`${upiVpa}\`.`;
      }
    }

    const digits = String(phone).replace(/\D/g, "");
    const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
    const whatsappUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(messageText)}`;

    await supabase.from("reminders").insert({
      institute_id: auth.user.institute_id,
      student_id: body.student_id,
      sent_by_user_id: auth.user.id,
      template_type: tmpl,
      recipient_phone: phone || "N/A",
      message_text: messageText,
      whatsapp_url: whatsappUrl,
      status: "generated",
    });

    return NextResponse.json({
      message_text: messageText,
      whatsapp_url: whatsappUrl,
      recipient_phone: phone,
    });
  } catch (err: any) {
    return NextResponse.json({ detail: err.message }, { status: 500 });
  }
}
