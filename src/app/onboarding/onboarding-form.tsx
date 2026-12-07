"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { checkSlug, completeOnboarding } from "@/app/actions";
import { MethodBadge, btn } from "@/components/brand";
import { BottomBar, Icon, Progress, TileButton, type IconName } from "@/components/ui";
import { WalletInput } from "@/components/wallet-input";
import { METHODS, formatHandle, type MethodKind } from "@/lib/methods";
import { suggestSlug } from "@/lib/slug";

const CATEGORIES: { label: string; icon: IconName }[] = [
  { label: "مطعم / كافيه", icon: "cup" },
  { label: "محل / سوبر ماركت", icon: "store" },
  { label: "بيع أونلاين", icon: "bag" },
  { label: "عيادة / خدمات طبية", icon: "health" },
  { label: "خدمات وحِرف", icon: "tool" },
  { label: "تاني", icon: "dots" },
];

const TOTAL = 5;

export function OnboardingForm({ base }: { base: string }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [holder, setHolder] = useState("");
  const [methods, setMethods] = useState<{ kind: MethodKind; handle: string }[]>([]);
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  // Smart default: the link follows the business name until the merchant edits it.
  const slug = customSlug ?? suggestSlug(name);
  const [slugState, setSlugState] = useState<{ ok: boolean; error?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  // Move focus to each new question so screen readers and keyboards follow the journey.
  useEffect(() => heading.current?.focus(), [step]);

  useEffect(() => {
    if (step !== 5 || !slug) return;
    const t = setTimeout(() => checkSlug(slug).then((r) => setSlugState(r)), 350);
    return () => clearTimeout(t);
  }, [slug, step]);

  const next = () => setStep((s) => Math.min(TOTAL, s + 1));
  const back = () => setStep((s) => Math.max(1, s - 1));

  function finish() {
    setError(null);
    start(async () => {
      const r = await completeOnboarding({ business_name: name, category, account_holder_name: holder, slug, methods });
      if (r?.error) setError(r.error);
    });
  }

  const titleCls = "font-display text-[44px] leading-[1.05] outline-none";
  const bigInput =
    "min-h-16 w-full rounded-2xl border-2 border-line bg-white px-4 text-xl font-bold focus:border-blue focus:outline-none";

  return (
    <div className="flex min-h-[calc(100dvh-120px)] flex-col gap-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          aria-label="رجوع"
          disabled={step === 1}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white disabled:opacity-0"
        >
          <Icon name="back" size={20} />
        </button>
        <Progress step={step} total={TOTAL} />
        <span className="ltr shrink-0 text-sm text-muted">
          {step}/{TOTAL}
        </span>
      </div>

      {step === 1 && (
        <>
          <h1 ref={heading} tabIndex={-1} className={titleCls}>
            اسم البيزنس إيه؟
          </h1>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && name.trim().length >= 2 && next()}
            placeholder="مثلاً: كافيه النيل"
            aria-label="اسم البيزنس"
            maxLength={80}
            className={bigInput}
          />
          <BottomBar>
            <button className={`${btn.primary} w-full min-h-14`} disabled={name.trim().length < 2} onClick={next}>
              التالي
            </button>
          </BottomBar>
        </>
      )}

      {step === 2 && (
        <>
          <h1 ref={heading} tabIndex={-1} className={titleCls}>
            بتشتغل في إيه؟
          </h1>
          <div className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((c) => (
              <TileButton
                key={c.label}
                icon={c.icon}
                title={c.label}
                selected={category === c.label}
                onClick={() => {
                  setCategory(c.label);
                  setTimeout(next, 180); // one tap answers and moves on
                }}
              />
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className="flex flex-col gap-2">
            <h1 ref={heading} tabIndex={-1} className={titleCls}>
              الفلوس هتوصل باسم مين؟
            </h1>
            <p className="text-ink-2">الاسم اللي بيظهر للعميل في التطبيق وهو بيحوّل.</p>
          </div>
          <input
            autoFocus
            value={holder}
            onChange={(e) => setHolder(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && holder.trim().length >= 2 && next()}
            placeholder="مثلاً: محمد أحمد"
            aria-label="اسم صاحب الحساب"
            maxLength={80}
            className={bigInput}
          />
          <BottomBar>
            <button className={`${btn.primary} w-full min-h-14`} disabled={holder.trim().length < 2} onClick={next}>
              التالي
            </button>
          </BottomBar>
        </>
      )}

      {step === 4 && (
        <>
          <div className="flex flex-col gap-2">
            <h1 ref={heading} tabIndex={-1} className={titleCls}>
              ضيف محافظك
            </h1>
            <p className="text-ink-2">اكتب الرقم أو عنوان InstaPay، وإحنا هنعرف نوعه.</p>
          </div>

          {methods.length > 0 && (
            <ul className="flex flex-col gap-2">
              {methods.map((m, i) => (
                <li key={i} className="flex min-h-16 items-center justify-between rounded-2xl bg-white px-4">
                  <span className="flex items-center gap-3">
                    <MethodBadge kind={m.kind} />
                    <span className="flex flex-col">
                      <span className="font-bold">{METHODS[m.kind].name}</span>
                      <span className="ltr text-end text-sm text-muted">{formatHandle(m.kind, m.handle)}</span>
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`شيل ${METHODS[m.kind].name}`}
                    onClick={() => setMethods((xs) => xs.filter((_, j) => j !== i))}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-danger hover:bg-red-50"
                  >
                    <Icon name="trash" size={20} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {methods.length < 2 ? (
            <WalletInput onAdd={(m) => setMethods((xs) => [...xs, { kind: m.kind, handle: m.handle }])} />
          ) : (
            <p className="rounded-2xl bg-white p-4 text-center text-sm text-ink-2">
              الباقة المجانية فيها محفظتين. تقدر تضيف أكتر بعدين من Pro.
            </p>
          )}

          <BottomBar>
            <button className={`${btn.primary} w-full min-h-14`} disabled={methods.length === 0} onClick={next}>
              التالي
            </button>
          </BottomBar>
        </>
      )}

      {step === 5 && (
        <>
          <div className="flex flex-col gap-2">
            <h1 ref={heading} tabIndex={-1} className={titleCls}>
              ده رابط صفحتك
            </h1>
            <p className="text-ink-2">الـ QR هيفتح الرابط ده. تقدر تعدّله.</p>
          </div>
          <div
            dir="ltr"
            className={`flex min-h-16 items-center overflow-hidden rounded-2xl border-2 bg-white ${
              slugState && !slugState.ok ? "border-danger" : slugState?.ok ? "border-[#0E7A4F]" : "border-line"
            }`}
          >
            <span className="ps-4 text-sm text-muted">{base.replace(/^https?:\/\//, "")}/</span>
            <input
              value={slug}
              aria-label="رابط الصفحة"
              onChange={(e) => {
                setSlugState(null);
                setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
              }}
              maxLength={30}
              className="min-h-14 w-full bg-transparent pe-4 text-xl font-bold focus:outline-none"
            />
            {slugState?.ok && (
              <span className="pe-4 text-[#0a7a55]">
                <Icon name="check" />
              </span>
            )}
          </div>
          <p role="status" className="min-h-5 text-sm text-danger">
            {slugState && !slugState.ok ? slugState.error : ""}
          </p>

          <div className="flex flex-col gap-1 rounded-2xl bg-white p-4 text-sm">
            <span className="text-muted">ملخّص</span>
            <span className="font-bold">
              {name} · {category}
            </span>
            <span>الفلوس باسم: {holder}</span>
            <span>{methods.map((m) => METHODS[m.kind].name).join(" + ")}</span>
          </div>

          {error && (
            <p role="alert" className="text-center text-sm text-danger">
              {error}
            </p>
          )}

          <BottomBar>
            <button className={`${btn.primary} w-full min-h-14`} disabled={pending || !slugState?.ok} onClick={finish}>
              {pending ? "بنجهّز صفحتك…" : "اعمل الـ QR بتاعي"}
            </button>
          </BottomBar>
        </>
      )}
    </div>
  );
}
