"use client";

import { useState } from "react";

/** A colour with both a picker and a typed hex code, for the QR and page-look designers. */
export function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  // A preset or the picker changed the colour: show its code in the text box.
  if (seen !== value) {
    setSeen(value);
    setText(value);
  }
  return (
    <div className="flex items-center gap-2">
      <span className="flex-1 text-sm">{label}</span>
      <input
        aria-label={`${label}: كود اللون`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value);
        }}
        className="ltr min-h-10 w-24 rounded-lg bg-cloud px-2 text-center font-num text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue"
      />
      <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-full border border-line" style={{ background: value }}>
        <span className="sr-only">{label}</span>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
    </div>
  );
}
