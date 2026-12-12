import type { Metadata } from "next";
import { getMethods, requireMerchant } from "@/lib/data";
import { normalizePageTheme } from "@/lib/page-theme";
import { LookEditor } from "./look-editor";

export const metadata: Metadata = { title: "شكل صفحة الدفع" };

export default async function LookPage() {
  const m = (await requireMerchant("/dashboard/look")).merchant;
  const methods = await getMethods(m.id);
  return (
    <LookEditor
      merchant={{
        slug: m.slug,
        business_name: m.business_name,
        account_holder_name: m.account_holder_name,
        city: m.city,
        logo_url: m.logo_url,
        verified: m.verified,
      }}
      initialColor={m.brand_color}
      initialCta={m.cta_text}
      initialTheme={normalizePageTheme(m.page_theme)}
      methods={methods}
    />
  );
}
