export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Without Supabase keys the app runs in demo mode with in-memory sample data. */
export const IS_DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY;

/** "email" works on any Supabase project; "phone" needs an SMS provider configured in Supabase Auth. */
export const AUTH_CHANNEL: "email" | "phone" = process.env.NEXT_PUBLIC_AUTH_CHANNEL === "phone" ? "phone" : "email";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
