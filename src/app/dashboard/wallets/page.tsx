import type { Metadata } from "next";
import { getMethods, getSession } from "@/lib/data";
import { methodLimit } from "@/lib/plans";
import { AddWallet, MethodRow } from "./wallets-client";

export const metadata: Metadata = { title: "المحافظ" };

export default async function WalletsPage() {
  const m = (await getSession())!.merchant!;
  const methods = await getMethods(m.id);
  const limit = methodLimit(m.plan);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-5xl">محافظك</h1>
        <span className="text-sm text-muted">
          {methods.length} من {Number.isFinite(limit) ? limit : "∞"}
        </span>
      </div>

      {methods.length > 0 && (
        <ul className="flex flex-col gap-2">
          {methods.map((pm) => (
            <MethodRow key={pm.id} method={pm} />
          ))}
        </ul>
      )}

      <AddWallet atLimit={methods.length >= limit} empty={methods.length === 0} />
    </div>
  );
}
