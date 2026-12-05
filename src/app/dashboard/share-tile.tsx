"use client";

import { useState } from "react";
import { TileButton } from "@/components/ui";

/** Native share sheet on phones (WhatsApp, Instagram…); copies the link elsewhere. */
export function ShareTile({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <TileButton
      icon="share"
      title={copied ? "اتنسخ ✓" : "شارك اللينك"}
      sub="واتساب، إنستجرام، فيسبوك"
      tone="dark"
      onClick={async () => {
        const data = { title: name, text: `ادفع لـ ${name} بمحفظتك أو InstaPay`, url };
        if (typeof navigator.share === "function") {
          try {
            await navigator.share(data);
            return;
          } catch {
            /* closed or blocked: fall back to copying */
          }
        }
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {}
      }}
    />
  );
}
