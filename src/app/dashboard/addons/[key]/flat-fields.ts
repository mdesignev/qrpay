import type { AddonKey } from "@/lib/addons";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "tel" | "url" | "email" | "date" | "select" | "checkbox" | "password" | "textarea";
  placeholder?: string;
  hint?: string;
  ltr?: boolean;
  options?: { value: string; label: string }[];
};

/** Add-ons whose settings are a handful of plain fields share one editor. */
export const FLAT_FIELDS: Partial<Record<AddonKey, Field[]>> = {
  social: [
    { name: "whatsapp", label: "رقم الواتساب", type: "tel", placeholder: "01xxxxxxxxx", ltr: true },
    { name: "phone", label: "رقم الاتصال", type: "tel", placeholder: "01xxxxxxxxx", ltr: true },
    { name: "instagram", label: "إنستجرام", placeholder: "اسم الحساب أو الرابط", ltr: true },
    { name: "facebook", label: "فيسبوك", placeholder: "اسم الصفحة أو الرابط", ltr: true },
    { name: "tiktok", label: "تيك توك", placeholder: "اسم الحساب أو الرابط", ltr: true },
  ],
  wifi: [
    { name: "ssid", label: "اسم الشبكة", ltr: true },
    { name: "password", label: "الباسورد", type: "password", ltr: true },
    {
      name: "security",
      label: "نوع الحماية",
      type: "select",
      options: [
        { value: "WPA", label: "WPA/WPA2 (الأشهر)" },
        { value: "WEP", label: "WEP" },
        { value: "nopass", label: "من غير باسورد" },
      ],
    },
    { name: "hidden", label: "الشبكة مخفية", type: "checkbox" },
  ],
  offers: [
    { name: "title", label: "العرض", placeholder: "خصم 20% على المشروبات الساقعة" },
    { name: "details", label: "التفاصيل", type: "textarea", placeholder: "من 2 لـ 6 العصر" },
    { name: "code", label: "كود الخصم (اختياري)", ltr: true, placeholder: "SUMMER20" },
    { name: "ends", label: "آخر يوم للعرض (اختياري)", type: "date", hint: "العرض بيختفي من الصفحة لوحده بعد اليوم ده." },
  ],
  tips: [
    { name: "label", label: "العنوان", placeholder: "بقشيش للفريق" },
    { name: "handle", label: "محفظة الفريق أو عنوان InstaPay", ltr: true, placeholder: "01xxxxxxxxx أو team@instapay" },
    { name: "amounts", label: "المبالغ المقترحة", ltr: true, placeholder: "10, 20, 50", hint: "لحد 4 مبالغ، بينهم فاصلة." },
  ],
  vcard: [
    { name: "name", label: "الاسم" },
    { name: "title", label: "الوظيفة", placeholder: "صاحب المحل" },
    { name: "phone", label: "الموبايل", type: "tel", ltr: true },
    { name: "email", label: "الإيميل", type: "email", ltr: true },
    { name: "website", label: "الموقع", type: "url", ltr: true, placeholder: "https://" },
    { name: "address", label: "العنوان" },
  ],
  whatsapp_order: [
    { name: "whatsapp", label: "رقم الواتساب اللي الطلبات هتوصله", type: "tel", ltr: true },
    { name: "note", label: "ملاحظة للزبون (اختياري)", placeholder: "التوصيل لحد 3 كيلو" },
  ],
  booking: [
    { name: "whatsapp", label: "رقم الواتساب اللي الحجوزات هتوصله", type: "tel", ltr: true },
    {
      name: "kind",
      label: "نوع الحجز",
      type: "select",
      options: [
        { value: "table", label: "حجز طاولة" },
        { value: "appointment", label: "حجز موعد" },
      ],
    },
    { name: "daysAhead", label: "الحجز متاح لكام يوم قدام", type: "tel", ltr: true, placeholder: "14" },
    { name: "note", label: "ملاحظة للزبون (اختياري)", placeholder: "الحجز بيتأكد برسالة منّا" },
  ],
  reviews: [
    {
      name: "googleUrl",
      label: "رابط التقييم على جوجل",
      type: "url",
      ltr: true,
      hint: "من جوجل ماب: صفحة محلك ← «اطلب تقييمات» ← انسخ الرابط.",
    },
    {
      name: "threshold",
      label: "يروح لجوجل من كام نجمة",
      type: "select",
      options: [
        { value: "4", label: "4 نجوم أو أكتر" },
        { value: "5", label: "5 نجوم بس" },
        { value: "3", label: "3 نجوم أو أكتر" },
      ],
      hint: "أقل من كده، الزبون بيكتب ملاحظته وتوصلك إنت.",
    },
  ],
  proof: [{ name: "note", label: "رسالة للزبون (اختياري)", placeholder: "ارفع صورة التحويل وهنأكد طلبك" }],
  bilingual: [
    { name: "name_en", label: "اسم البيزنس بالإنجليزي", ltr: true },
    { name: "cta_en", label: "الجملة فوق المحافظ بالإنجليزي", ltr: true, placeholder: "Pay with your wallet" },
    { name: "holder_en", label: "اسم صاحب الحساب بالإنجليزي", ltr: true },
  ],
};
