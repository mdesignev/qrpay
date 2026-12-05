"use client";

import Link from "next/link";
import { useActionState } from "react";
import { sendCode, verifyCode, type FormState } from "@/app/actions";
import { FormError, btn, field } from "@/components/brand";

export function LoginForm({ channel, next, demo }: { channel: "email" | "phone"; next: string; demo: boolean }) {
  const [sent, send, sending] = useActionState<FormState, FormData>(sendCode, undefined);
  const [verified, verify, verifying] = useActionState<FormState, FormData>(verifyCode, undefined);
  const step = verified?.step ?? sent?.step;
  const target = verified?.target ?? sent?.target ?? "";

  if (step === "code") {
    return (
      <form action={verify} className="mt-6 flex flex-col gap-4">
        <input type="hidden" name="target" value={target} />
        <input type="hidden" name="next" value={next} />
        <label className={field.label}>
          الكود اللي وصلك على <span className="ltr font-normal text-muted">{target}</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={8}
            className={`${field.input} ltr text-center font-display text-2xl tracking-[0.4em]`}
          />
        </label>
        <FormError message={verified?.error} />
        <button className={btn.primary} disabled={verifying}>
          {verifying ? "بنتأكد…" : "تأكيد"}
        </button>
      </form>
    );
  }

  return (
    <form action={send} className="mt-6 flex flex-col gap-4">
      <label className={field.label}>
        {channel === "phone" ? "رقم الموبايل" : "الإيميل"}
        <input
          name="target"
          type={channel === "phone" ? "tel" : "email"}
          inputMode={channel === "phone" ? "tel" : "email"}
          autoComplete={channel === "phone" ? "tel" : "email"}
          placeholder={channel === "phone" ? "01XXXXXXXXX" : "you@example.com"}
          required={!demo}
          className={`${field.input} ltr`}
        />
      </label>
      <FormError message={sent?.error} />
      <button className={btn.primary} disabled={sending}>
        {demo ? "ادخل على الحساب التجريبي" : sending ? "بنبعت…" : "ابعت الكود"}
      </button>
      <p className="text-xs leading-relaxed text-muted">
        بالتسجيل إنت موافق على <Link href="/legal/terms" className="underline">الشروط</Link> و
        <Link href="/legal/privacy" className="underline">سياسة الخصوصية</Link>.
      </p>
    </form>
  );
}
