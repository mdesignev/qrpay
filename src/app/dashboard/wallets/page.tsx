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
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">محافظك</h1>
        <span className="text-sm text-muted">
          {methods.length} من {limit > 10 ? "∞" : limit}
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
