import "server-only";
import { sql } from "./db";
import { IS_DEMO, siteUrl } from "./env";
import { sendMail } from "./mail";

/**
 * Short notification emails. A failed send never breaks the action that triggered it:
 * the request or review is already saved, so the error is only logged.
 */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

async function send(to: string, subject: string, lines: string[], link?: { href: string; label: string }) {
  const text = [...lines, ...(link ? ["", `${link.label}: ${link.href}`] : [])].join("\n");
  const html =
    `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.7">` +
    lines.map((l) => `<p style="margin:0 0 8px">${esc(l)}</p>`).join("") +
    (link ? `<p style="margin:16px 0 0"><a href="${esc(link.href)}">${esc(link.label)}</a></p>` : "") +
    `</div>`;
  try {
    await sendMail({ to, subject, text, html });
  } catch (e) {
    console.error(`[notify] could not send "${subject}" to ${to}:`, e);
  }
}

/** Every address in ADMIN_EMAILS (the same list that grants /admin access). */
export async function notifyStaff(subject: string, lines: string[], path = "/admin") {
  const to = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!to.length) return;
  await send(to.join(", "), subject, lines, { href: `${siteUrl()}${path}`, label: "افتح لوحة الإدارة" });
}

/** The merchant's sign-in email. */
export async function notifyMerchant(merchantId: string, subject: string, lines: string[], path = "/dashboard") {
  if (IS_DEMO) {
    console.log(`[notify:demo] merchant=${merchantId} ${subject}\n${lines.join("\n")}`);
    return;
  }
  try {
    const rows = await sql()`select email from auth.users where id = ${merchantId} limit 1`;
    const email = rows[0]?.email as string | undefined;
    if (email) await send(email, subject, lines, { href: `${siteUrl()}${path}`, label: "افتح لوحة التحكم" });
  } catch (e) {
    console.error("[notify] merchant lookup failed:", e);
  }
}
