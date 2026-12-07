import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const SCRYPT_PREFIX = "scrypt$";

function getSigningSecret(): string {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SECRET_KEY ||
    "";
  if (!secret) {
    throw new Error("Missing server signing secret (SUPABASE_SERVICE_ROLE_KEY or SESSION_SECRET).");
  }
  return crypto.createHash("sha256").update(`vaishnavi-jwt-key:${secret}`).digest("hex");
}

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

export function needsPasswordRehash(storedPassword: string): boolean {
  return !storedPassword.startsWith(SCRYPT_PREFIX);
}

export function verifyPassword(plainPassword: string, storedPassword: string): boolean {
  if (!plainPassword || !storedPassword) return false;
  if (storedPassword.startsWith(SCRYPT_PREFIX)) {
    const parts = storedPassword.split("$");
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy plaintext compatibility for initial seeded accounts (auto-upgraded on login)
  const a = Buffer.from(plainPassword, "utf8");
  const b = Buffer.from(storedPassword, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface SessionPayload {
  sub: string;
  login_id: string;
  role: "admin" | "staff" | "student";
  institute_id: string;
  student_profile_id?: string | null;
  staff_profile_id?: string | null;
  exp: number;
}

export function signSessionToken(payload: SessionPayload): string {
  const secret = getSigningSecret();
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    if (!token || !token.includes(".")) return null;
    const [data, sig] = token.split(".", 2);
    if (!data || !sig) return null;
    const secret = getSigningSecret();
    const expectedSig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!decoded?.sub || !decoded?.role || !decoded?.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export interface AuthContext {
  user: {
    id: string;
    institute_id: string;
    login_id: string;
    role: "admin" | "staff" | "student";
    full_name: string;
    email?: string | null;
    phone?: string | null;
    student_profile_id?: string | null;
    staff_profile_id?: string | null;
  };
  supabase: ReturnType<typeof getSupabaseAdmin>;
}

export async function requireAuth(
  req: NextRequest,
  allowedRoles?: Array<"admin" | "staff" | "student">
): Promise<{ auth?: AuthContext; errorResponse?: NextResponse }> {
  if (!isSupabaseConfigured()) {
    return {
      errorResponse: NextResponse.json({ detail: "Database not configured" }, { status: 503 }),
    };
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return {
      errorResponse: NextResponse.json({ detail: "Authentication required" }, { status: 401 }),
    };
  }

  const session = verifySessionToken(token);
  if (!session) {
    return {
      errorResponse: NextResponse.json({ detail: "Invalid or expired session token" }, { status: 401 }),
    };
  }

  const supabase = getSupabaseAdmin();
  const { data: dbUser, error } = await supabase
    .from("users")
    .select("id, institute_id, login_id, role, full_name, email, phone, is_active")
    .eq("id", session.sub)
    .maybeSingle();

  if (error || !dbUser || !dbUser.is_active) {
    return {
      errorResponse: NextResponse.json({ detail: "Session invalid or account deactivated" }, { status: 401 }),
    };
  }

  if (allowedRoles && !allowedRoles.includes(dbUser.role as any)) {
    return {
      errorResponse: NextResponse.json({ detail: "Forbidden: insufficient role permissions" }, { status: 403 }),
    };
  }

  let studentProfileId: string | null = session.student_profile_id || null;
  let staffProfileId: string | null = session.staff_profile_id || null;

  if (dbUser.role === "student" && !studentProfileId) {
    const { data: sp } = await supabase
      .from("student_profiles")
      .select("id")
      .eq("user_id", dbUser.id)
      .maybeSingle();
    studentProfileId = sp?.id || null;
  } else if (dbUser.role === "staff" && !staffProfileId) {
    const { data: stp } = await supabase
      .from("staff_profiles")
      .select("id")
      .eq("user_id", dbUser.id)
      .maybeSingle();
    staffProfileId = stp?.id || null;
  }

  return {
    auth: {
      user: {
        id: dbUser.id,
        institute_id: dbUser.institute_id,
        login_id: dbUser.login_id,
        role: dbUser.role,
        full_name: dbUser.full_name,
        email: dbUser.email,
        phone: dbUser.phone,
        student_profile_id: studentProfileId,
        staff_profile_id: staffProfileId,
      },
      supabase,
    },
  };
}

/** Generate collision-safe sequential codes (e.g. STU0001, STF0001, ADM0001, REC-2026-0001). */
export async function generateNextSequentialCode(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  table: string,
  column: string,
  prefix: string,
  padLength = 4
): Promise<string> {
  const { data } = await supabase.from(table).select(column).ilike(column, `${prefix}%`);
  let maxNum = 0;
  for (const row of (data as any[]) || []) {
    const match = String(row?.[column] || "").match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(padLength, "0")}`;
}
