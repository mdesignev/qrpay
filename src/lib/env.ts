/** Without DATABASE_URL the app runs in demo mode with in-memory sample data. */
export const IS_DEMO = !process.env.DATABASE_URL;

/** Sign-in is by a code sent to email. */
export const AUTH_CHANNEL = "email" as const;

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
