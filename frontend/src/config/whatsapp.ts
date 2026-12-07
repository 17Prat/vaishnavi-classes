// Central WhatsApp Configuration for Vaishnavi Classes
export const BUSINESS_WHATSAPP_NUMBER = "919664257346";
export const INSTITUTE_NAME = "Vaishnavi Classes";
export const INSTITUTE_TAGLINE = "Since 1996";

/**
 * Normalizes phone number into international format without '+', spaces, or symbols.
 * Example: "9664257346" -> "919664257346"
 */
export function normalizePhoneNumber(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

export interface EnquiryData {
  customerName: string;
  mobileNumber: string;
  email?: string;
  serviceType: string;
  message: string;
}

/**
 * Prepares the standard WhatsApp Enquiry Message per specification
 */
export function formatEnquiryWhatsAppMessage(data: EnquiryData): string {
  const name = (data?.customerName || "").trim();
  const phone = (data?.mobileNumber || "").trim();
  const emailText = data?.email && data.email.trim() ? data.email.trim() : "Not provided";
  const service = (data?.serviceType || "General Information").trim();
  const msg = (data?.message || "").trim();

  return (
    `*New Website Enquiry*\n\n` +
    `Customer Name: ${name || "Visitor"}\n` +
    `Mobile Number: ${phone || "Not provided"}\n` +
    `Email: ${emailText}\n` +
    `Service: ${service}\n` +
    `Message: ${msg || "Enquiry regarding admissions and fees"}\n\n` +
    `Source: Website Contact Form`
  );
}

/**
 * Generates official Click-to-Chat URL
 * Format: https://wa.me/91XXXXXXXXXX?text=ENCODED_MESSAGE
 */
export function getEnquiryWhatsAppUrl(data: EnquiryData, targetNumber: string = BUSINESS_WHATSAPP_NUMBER): string {
  const cleanNumber = normalizePhoneNumber(targetNumber);
  const text = formatEnquiryWhatsAppMessage(data);
  const encodedText = encodeURIComponent(text);
  return `https://wa.me/${cleanNumber}?text=${encodedText}`;
}

/**
 * Generates direct chat WhatsApp URL for general inquiries
 */
export function getDirectChatWhatsAppUrl(
  message: string = "Hello Vaishnavi Classes, I would like to inquire about course admissions and fees.",
  targetNumber: string = BUSINESS_WHATSAPP_NUMBER
): string {
  const cleanNumber = normalizePhoneNumber(targetNumber);
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${cleanNumber}?text=${encodedText}`;
}

/**
 * Opens WhatsApp link safely on both mobile devices and desktop
 */
export function openWhatsAppChat(url: string, directMobileRedirect = false) {
  if (typeof window === "undefined") return;

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile && directMobileRedirect) {
    // On iOS/Android after async submit, direct navigation opens WhatsApp without popup blocker
    window.location.assign(url);
  } else if (isMobile) {
    window.open(url, "_blank");
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export interface CredentialsWhatsAppData {
  fullName: string;
  loginId: string;
  password?: string;
  roleLabel?: string;
  courseName?: string;
  portalUrl?: string;
}

export function formatCredentialsWhatsAppMessage(data: CredentialsWhatsAppData): string {
  const loginUrl =
    data.portalUrl ||
    (typeof window !== "undefined" ? `${window.location.origin}/login` : "https://vaishnavi-classes.netlify.app/login");

  const lines = [
    `*Vaishnavi Classes — Portal Login Details*`,
    ``,
    `Hello ${data.fullName || "Student"},`,
    `Your portal account details are ready:`,
    ``,
    `*User ID / Login ID:* ${data.loginId}`,
  ];
  if (data.password) {
    lines.push(`*Password:* ${data.password}`);
  }
  if (data.courseName) {
    lines.push(`*Course / Batch:* ${data.courseName}`);
  } else if (data.roleLabel) {
    lines.push(`*Account Role:* ${data.roleLabel}`);
  }
  lines.push(
    ``,
    `Login Link: ${loginUrl}`,
    ``,
    `Note: Aap sign in karne ke baad Profile / Settings se apna User ID aur Password change bhi kar sakte hain.`
  );
  return lines.join("\n");
}

export function getCredentialsWhatsAppUrl(data: CredentialsWhatsAppData, studentPhone: string): string {
  const cleanNumber = normalizePhoneNumber(studentPhone) || BUSINESS_WHATSAPP_NUMBER;
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(formatCredentialsWhatsAppMessage(data))}`;
}
