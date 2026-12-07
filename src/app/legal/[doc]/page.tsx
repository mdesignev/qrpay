import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

// DRAFT legal copy. Must be reviewed by an Egyptian fintech lawyer before launch.
const DOCS = {
  terms: {
    title: "شروط الاستخدام",
    sections: [
      ["طبيعة الخدمة", "QRPAY أداة برمجية لعرض بيانات الاستلام الخاصة بالتاجر (عنوان InstaPay وأرقام المحافظ) في صفحة وكود QR. QRPAY ليست بنكاً ولا مقدّم خدمات دفع، ولا تستلم أو تحتفظ أو تنقل أي أموال."],
      ["مسؤولية التاجر", "التاجر مسؤول عن صحة بيانات الاستلام اللي بيضيفها، وإنها باسمه أو باسم نشاطه، وعن الالتزام بالقوانين الضريبية والتجارية."],
      ["التحويلات", "أي تحويل بيتم مباشرةً بين العميل والتاجر عبر InstaPay أو مزوّد المحفظة، ويخضع لشروطهم. QRPAY غير مسؤولة عن أي تحويل خاطئ أو نزاع عليه."],
      ["الاشتراكات", "الباقات المدفوعة بتتجدّد شهرياً أو سنوياً، وتقدر تلغيها في أي وقت قبل التجديد."],
      ["الإيقاف", "من حقنا نوقف أي حساب بيستخدم الخدمة في احتيال أو انتحال شخصية تاجر تاني."],
    ],
  },
  privacy: {
    title: "سياسة الخصوصية",
    sections: [
      ["بنجمع إيه", "بيانات التسجيل (الإيميل أو الموبايل)، وبيانات البيزنس وبيانات الاستلام اللي بتضيفها، وإحصائيات مجهّلة عن زيارات صفحة الدفع (عدد ووقت ووسيلة، من غير بيانات العميل)."],
      ["مين يشوف إيه", "بيانات الاستلام بتظهر للعامة في صفحة الدفع عن قصد. باقي بياناتك مش بتظهر لأي حد."],
      ["مش بنجمع", "أي بيانات عن محافظ العملاء أو أرصدتهم أو تحويلاتهم."],
      ["حقوقك", "تقدر تعدّل بياناتك أو تمسح حسابك في أي وقت من الإعدادات أو بالتواصل معانا."],
    ],
  },
} as const;

type DocKey = keyof typeof DOCS;

export async function generateMetadata({ params }: PageProps<"/legal/[doc]">): Promise<Metadata> {
  const { doc } = await params;
  return { title: DOCS[doc as DocKey]?.title ?? "قانوني" };
}

export default async function LegalPage({ params }: PageProps<"/legal/[doc]">) {
  const { doc } = await params;
  const d = DOCS[doc as DocKey];
  if (!d) notFound();
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-14">
        <h1 className="font-display text-5xl">{d.title}</h1>
        <p className="mt-3 rounded-xl border border-warn-line bg-warn-bg px-4 py-3 text-sm text-warn-ink">
          مسودة أولية للمراجعة القانونية، وليست النسخة النهائية.
        </p>
        <div className="mt-8 flex flex-col gap-6">
          {d.sections.map(([h, body]) => (
            <section key={h}>
              <h2 className="text-xl font-bold">{h}</h2>
              <p className="mt-2 leading-loose text-ink-2">{body}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
