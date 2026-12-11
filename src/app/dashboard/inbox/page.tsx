import type { Metadata } from "next";
import { markInboxSeen } from "@/app/addon-actions";
import { getInbox, requireMerchant } from "@/lib/data";

export const metadata: Metadata = { title: "الوارد" };

const when = (iso: string) =>
  new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** Transfer screenshots («إثبات التحويل») and private feedback («تقييمات وفيدباك»). */
export default async function InboxPage() {
  const m = (await requireMerchant()).merchant;
  const items = await getInbox(m.id);
  const unseen = items.filter((i) => !i.seen).length;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-5xl">الوارد</h1>
        {unseen > 0 && (
          <form action={markInboxSeen}>
            <button className="inline-flex min-h-11 items-center rounded-full border-2 border-night px-5 text-sm font-bold hover:bg-white">
              علّم الكل اتشاف ({unseen})
            </button>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-[24px] bg-white p-6">لسه مفيش حاجة. صور التحويل والملاحظات اللي الزباين بيبعتوها بتظهر هنا.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((i) => (
            <li key={i.id} className={`flex gap-4 rounded-[24px] bg-white p-4 ${i.seen ? "" : "ring-[3px] ring-sun"}`}>
              {i.kind === "proof" && i.file_path && (
                <a href={i.file_path} target="_blank" rel="noopener noreferrer" className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.file_path} alt="صورة التحويل" className="h-28 w-20 rounded-xl object-cover" />
                </a>
              )}
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-muted">
                  {i.kind === "proof" ? "صورة تحويل" : "ملاحظة"} · {when(i.created_at)}
                </span>
                {i.kind === "proof" ? (
                  <>
                    <span className="font-bold">{i.payload.payer || "زبون"}</span>
                    {i.payload.amount && <span className="font-num">{i.payload.amount} ج.م</span>}
                  </>
                ) : (
                  <>
                    <span aria-label={`${i.payload.rating} من 5`} className="text-[#F5B400]">
                      {"★".repeat(i.payload.rating ?? 0)}
                      <span className="text-line">{"★".repeat(5 - (i.payload.rating ?? 0))}</span>
                    </span>
                    <p className="leading-relaxed">{i.payload.text}</p>
                    {i.payload.contact && <span className="ltr text-end text-sm text-muted">{i.payload.contact}</span>}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
