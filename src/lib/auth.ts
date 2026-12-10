import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { sendMail } from "./mail";

/** Email sign-in with a 6-digit code, and database-backed sessions in an httpOnly cookie. */

export const SESSION_COOKIE = "qrpay_session";
const SESSION_DAYS = 30;
const CODE_MINUTES = 10;
const MAX_CODES_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;

const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const pepper = () => process.env.SESSION_SECRET ?? "";
const codeHash = (email: string, code: string) => sha(`${pepper()}:${email}:${code}`);

export type AuthUser = { id: string; email: string };

export async function sendSignInCode(email: string): Promise<{ error?: string }> {
  const db = sql();
  const [{ n }] = await db`select count(*)::int as n from auth.otp_codes where email = ${email} and created_at > now() - interval '1 hour'`;
  if (n >= MAX_CODES_PER_HOUR) return { error: "RATE_LIMIT" };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db`insert into auth.otp_codes (email, code_hash, expires_at)
           values (${email}, ${codeHash(email, code)}, now() + ${`${CODE_MINUTES} minutes`}::interval)`;
  try {
    await sendMail({
      to: email,
      subject: `كود الدخول لـ QRPAY: ${code}`,
      text: `كود الدخول بتاعك: ${code}\nالكود شغال ${CODE_MINUTES} دقايق.\nلو مش إنت اللي طلبته، تجاهل الرسالة دي.`,
      html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;color:#0B1A8C">
        <p>كود الدخول بتاعك:</p>
        <p style="font-size:34px;font-weight:700;letter-spacing:6px;direction:ltr;text-align:right">${code}</p>
        <p>الكود شغال ${CODE_MINUTES} دقايق. لو مش إنت اللي طلبته، تجاهل الرسالة دي.</p></div>`,
    });
  } catch (e) {
    console.error("[auth] sending code failed", e);
    return { error: "MAIL_FAILED" };
  }
  return {};
}

/** Checks the latest unexpired code; on success creates the user if needed and starts a session. */
export async function verifySignInCode(email: string, code: string): Promise<{ user?: AuthUser; error?: string }> {
  const db = sql();
  const [row] = await db`select id, code_hash, attempts from auth.otp_codes
                         where email = ${email} and expires_at > now() order by created_at desc limit 1`;
  if (!row || row.attempts >= MAX_ATTEMPTS) return { error: "EXPIRED" };
  const a = Buffer.from(row.code_hash, "hex");
  const b = Buffer.from(codeHash(email, code), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await db`update auth.otp_codes set attempts = attempts + 1 where id = ${row.id}`;
    return { error: "WRONG" };
  }
  await db`delete from auth.otp_codes where email = ${email}`;
  const [user] = await db`insert into auth.users (email, last_sign_in_at) values (${email}, now())
                          on conflict (email) do update set last_sign_in_at = now()
                          returning id, email`;
  await startSession(user.id);
  return { user: { id: user.id, email: user.email } };
}

async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await sql()`insert into auth.sessions (token_hash, user_id, expires_at) values (${sha(token)}, ${userId}, ${expires})`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function currentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await sql()`select u.id, u.email from auth.sessions s join auth.users u on u.id = s.user_id
                            where s.token_hash = ${sha(token)} and s.expires_at > now()`;
  return row ? { id: row.id, email: row.email } : null;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql()`delete from auth.sessions where token_hash = ${sha(token)}`;
  jar.delete(SESSION_COOKIE);
}
