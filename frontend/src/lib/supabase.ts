import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && (supabaseServiceKey || supabaseAnonKey));
}

let cachedBrowserClient: SupabaseClient | null = null;

// Lazy browser / public client (never throws at Next.js build time if env vars are absent)
export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!cachedBrowserClient) {
    cachedBrowserClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return cachedBrowserClient;
}

// Server-side admin client (bypasses RLS for API routes)
export function getSupabaseAdmin(): SupabaseClient {
  const key = supabaseServiceKey || supabaseAnonKey;
  if (!supabaseUrl || !key) {
    throw new Error("Missing Supabase URL or Key in environment variables.");
  }
  return createClient(supabaseUrl, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
