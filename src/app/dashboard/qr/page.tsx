import type { Metadata } from "next";
import { getMethods, getSession } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { METHODS } from "@/lib/methods";
import { PLANS } from "@/lib/plans";
import { payUrl } from "@/lib/qr";
import { QrEditor } from "./qr-editor";

export const metadata: Metadata = { title: "تصميم الـ QR" };

export default async function QrPage() {
  const m = (await getSession())!.merchant!;
  const methods = (await getMethods(m.id)).filter((x) => x.is_active);
  const names = [...new Set(methods.map((x) => METHODS[x.kind].name))];
  return (
    <QrEditor
      url={payUrl(siteUrl(), m.slug)}
      businessName={m.business_name}
      initialColor={m.brand_color}
      initialCta={m.cta_text}
      logoUrl={m.logo_url}
      verified={m.verified}
      methodNames={names.length ? names : ["InstaPay", "المحافظ"]}
      watermark={PLANS[m.plan].branding}
    />
  );
}
