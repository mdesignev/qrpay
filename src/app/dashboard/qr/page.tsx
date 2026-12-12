import type { Metadata } from "next";
import { getMethods, getPlans, requireMerchant } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { METHODS } from "@/lib/methods";
import { payUrl } from "@/lib/qr";
import { normalizeQrStyle } from "@/lib/qr-style";
import { QrEditor } from "./qr-editor";

export const metadata: Metadata = { title: "تصميم الـ QR" };

export default async function QrPage() {
  const m = (await requireMerchant()).merchant;
  const methods = (await getMethods(m.id)).filter((x) => x.is_active);
  const names = [...new Set(methods.map((x) => METHODS[x.kind].name))];
  return (
    <QrEditor
      url={payUrl(siteUrl(), m.slug)}
      businessName={m.business_name}
      initialColor={m.brand_color}
      initialCta={m.cta_text}
      initialStyle={normalizeQrStyle(m.qr_style)}
      logoUrl={m.logo_url}
      verified={m.verified}
      methodNames={names.length ? names : ["InstaPay", "المحافظ"]}
      watermark={(await getPlans())[m.plan].branding}
    />
  );
}
