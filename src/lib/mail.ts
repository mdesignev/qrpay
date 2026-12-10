import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * SMTP sender for sign-in codes (any provider; the sending domain must be verified with it):
 * e.g. Brevo: SMTP_HOST=smtp-relay.brevo.com, SMTP_PORT=587, SMTP_USER/SMTP_PASS from Brevo, MAIL_FROM="QRPAY <no-reply@your-domain>"
 * Without SMTP_HOST (local development) the message is printed to the server log instead.
 */
let transport: Transporter | null = null;

export async function sendMail(m: { to: string; subject: string; text: string; html: string }) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    console.log(`[mail:dev] to=${m.to} subject=${m.subject}\n${m.text}`);
    return;
  }
  const port = Number(process.env.SMTP_PORT ?? 465);
  transport ??= nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // On 587 the connection must upgrade to TLS before the password is sent.
    requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM ?? `QRPAY <${process.env.SMTP_USER}>`,
    to: m.to,
    subject: m.subject,
    text: m.text,
    html: m.html,
  });
}
