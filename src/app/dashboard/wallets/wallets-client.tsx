"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addMethod, deleteMethod, toggleMethod } from "@/app/actions";
import { MethodBadge, btn } from "@/components/brand";
import { Icon } from "@/components/ui";
import { WalletInput } from "@/components/wallet-input";
import { METHODS, formatHandle } from "@/lib/methods";
import type { PaymentMethod } from "@/lib/types";

export function MethodRow({ method }: { method: PaymentMethod }) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const name = METHODS[method.kind].name;

  return (
    <li className={`flex flex-col gap-3 rounded-[22px] bg-white p-4 ${method.is_active ? "" : "opacity-60"}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-3">
          <MethodBadge kind={method.kind} size={44} />
          <span className="flex min-w-0 flex-col">
            <span className="font-bold">{name}</span>
            <span className="ltr truncate text-end text-sm text-muted">{formatHandle(method.kind, method.handle)}</span>
          </span>
        </span>
        {/* A real switch: one tap hides or shows this wallet on the payment page */}
        <button
          type="button"
          role="switch"
          aria-checked={method.is_active}
          aria-label={`إظهار ${name} في صفحة الدفع`}
          disabled={pending}
          onClick={() => start(() => toggleMethod(method.id, !method.is_active))}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${method.is_active ? "bg-blue" : "bg-line"}`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
              method.is_active ? "start-7" : "start-1"
            }`}
          />
        </button>
      </div>
      {confirming ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={`${btn.secondary} min-h-11`} onClick={() => setConfirming(false)}>
            لأ، سيبها
          </button>
          <button
            type="button"
            className="min-h-11 rounded-[14px] bg-danger font-bold text-white"
            disabled={pending}
            onClick={() => start(() => deleteMethod(method.id))}
          >
            أيوه، امسحها
          </button>
        </div>
      ) : (
        <button type="button" className={`${btn.danger} self-start`} onClick={() => setConfirming(true)}>
          <Icon name="trash" size={18} />
          مسح
        </button>
      )}
    </li>
  );
}

export function AddWallet({ atLimit, empty }: { atLimit: boolean; empty: boolean }) {
  const [open, setOpen] = useState(empty);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [hitLimit, setHitLimit] = useState(false);

  if (atLimit || hitLimit) {
    return (
      <Link href="/pricing" className="flex items-center gap-4 rounded-[22px] bg-night p-5 text-white">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-mint text-night">
          <Icon name="plus" />
        </span>
        <span className="flex flex-col">
          <span className="font-bold">عاوز محافظ أكتر؟</span>
          <span className="text-sm text-[#B9C2E8]">رقّي لـ Pro وضيف براحتك</span>
        </span>
      </Link>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-20 items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-blue text-lg font-bold text-blue"
      >
        <Icon name="plus" />
        ضيف محفظة
      </button>
    );
  }

  return (
    <section aria-label="إضافة محفظة" className="flex flex-col gap-3 rounded-[22px] bg-cloud">
      <WalletInput
        allowLink
        busy={pending}
        serverError={error}
        onAdd={(m) =>
          new Promise<void>((resolve) =>
            start(async () => {
              const fd = new FormData();
              fd.set("kind", m.kind);
              fd.set("handle", m.handle);
              fd.set("link", m.link);
              const r = await addMethod(undefined, fd);
              if (r?.error === "LIMIT") setHitLimit(true);
              else if (r?.error) setError(r.error);
              else {
                setError(undefined);
                setOpen(false);
              }
              resolve();
            }),
          )
        }
      />
    </section>
  );
}
