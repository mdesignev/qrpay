import { vcardText, type VcardSettings } from "@/lib/addon-schemas";
import { getPublicPage } from "@/lib/data";

/** «كارت بزنس رقمي»: a .vcf the payer's phone adds to contacts. */
export async function GET(_: Request, ctx: RouteContext<"/[slug]/vcard">) {
  const { slug } = await ctx.params;
  const page = await getPublicPage(slug);
  const v = page && !page.locked ? (page.addons?.vcard as VcardSettings | undefined) : undefined;
  if (!page || page.locked || !v?.name) return new Response("Not found", { status: 404 });
  return new Response(vcardText(v, page.merchant.business_name), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${page.merchant.slug}.vcf"`,
      "Cache-Control": "no-store",
    },
  });
}
