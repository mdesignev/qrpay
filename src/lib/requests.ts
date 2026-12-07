import type { Addon } from "./addons";
import type { Plans } from "./plans";
import type { PaymentRequest } from "./types";

/** "برو شهري" for a subscription, "إضافة: المنيو (سنة)" for an add-on. */
export function requestLabel(r: Pick<PaymentRequest, "kind" | "plan" | "cycle" | "addon_key">, plans: Plans, catalog: Addon[]) {
  if (r.kind === "addon") {
    const name = catalog.find((a) => a.key === r.addon_key)?.name ?? r.addon_key;
    return `إضافة: ${name} (سنة)`;
  }
  return `${r.plan ? plans[r.plan].name : ""} ${r.cycle === "annual" ? "سنوي" : "شهري"}`.trim();
}
