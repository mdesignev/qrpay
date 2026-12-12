"use client";

import { useState } from "react";
import { MethodBadge, btn } from "./brand";
import { Icon } from "./ui";
import { LINK_KINDS, METHOD_KINDS, METHODS, detectKind, validateHandle, validatePayLink, type MethodKind } from "@/lib/methods";

type Props = {
  onAdd: (m: { kind: MethodKind; handle: string; link: string }) => void | Promise<void>;
  busy?: boolean;
  allowLink?: boolean;
  serverError?: string;
};

/**
 * One smart field: type a number or an InstaPay address, the wallet is detected
 * from it, and the merchant can tap another wallet if the guess is wrong.
 */
export function WalletInput({ onAdd, busy, allowLink, serverError }: Props) {
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<MethodKind | null>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const detected = detectKind(value);
  const kind = picked ?? detected;

  async function submit() {
    if (!kind) {
      setError("اختار نوع المحفظة.");
      return;
    }
    const v = validateHandle(kind, value);
    if (!v.ok) {
      setError(v.error);
      return;
    }
    const l = allowLink && LINK_KINDS.includes(kind) ? validatePayLink(kind, link) : null;
    if (l && !l.ok) {
      setError(l.error);
      return;
    }
    setError(null);
    await onAdd({ kind, handle: v.value, link: l?.ok ? (l.value ?? "") : "" });
    setValue("");
    setPicked(null);
    setLink("");
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="sr-only" htmlFor="wallet-value">
        رقم المحفظة أو عنوان InstaPay
      </label>
      <input
        id="wallet-value"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setPicked(null);
          setError(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), submit())}
        placeholder="010… أو name@instapay"
        inputMode="text"
        autoComplete="off"
        className="ltr min-h-16 w-full rounded-2xl border-2 border-line bg-white px-4 text-center font-num text-2xl font-bold placeholder:text-base placeholder:font-normal placeholder:text-muted/60 focus:border-blue focus:outline-none"
      />

      <div role="radiogroup" aria-label="نوع المحفظة" className="grid grid-cols-4 gap-2">
        {METHOD_KINDS.map((k) => {
          const on = kind === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPicked(k)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-[11px] font-bold transition ${
                on ? "bg-white ring-2 ring-blue" : "bg-white/60 text-muted"
              }`}
            >
              <MethodBadge kind={k} size={30} />
              {METHODS[k].name}
            </button>
          );
        })}
      </div>
      {detected && !picked && value.length >= 3 && (
        <p className="text-center text-xs text-muted">
          اتعرّفنا عليها: <strong className="text-night">{METHODS[detected].name}</strong>. لو غلط، دوس على الصح.
        </p>
      )}

      {allowLink && kind && LINK_KINDS.includes(kind) && (
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          aria-label={`لينك ${METHODS[kind].name} الرسمي (اختياري)`}
          placeholder={kind === "instapay" ? "لينك دفع InstaPay (اختياري) https://ipn.eg/…" : "لينك فودافون كاش (اختياري) http://vf.eg/vfcash?…"}
          className="ltr min-h-12 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-blue focus:outline-none"
        />
      )}

      {(error || serverError) && (
        <p role="alert" className="text-center text-sm text-danger">
          {error || serverError}
        </p>
      )}

      <button type="button" onClick={submit} disabled={busy || !value} className={`${btn.secondary} min-h-14`}>
        <Icon name="plus" size={20} />
        {busy ? "بنضيف…" : "ضيف المحفظة"}
      </button>
    </div>
  );
}
