import { socialLinks, type SocialSettings } from "@/lib/addons";

const GLYPH: Record<string, React.ReactNode> = {
  whatsapp: <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20zm5-11c0 3 3 6 6 6l1.5-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2L9 9z" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" />
    </>
  ),
  facebook: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8z" />,
  tiktok: <path d="M14 3v11a3.5 3.5 0 1 1-3-3.5V7a7.5 7.5 0 1 0 7 7.5V9a6 6 0 0 0 3 1V6a4 4 0 0 1-4-3h-3z" />,
};

/** «السوشيال والتواصل» add-on: round buttons under the wallets. */
export function SocialRow({ settings, lang = "ar" }: { settings: SocialSettings; lang?: "ar" | "en" }) {
  const links = socialLinks(settings, lang);
  if (links.length === 0) return null;
  return (
    <nav aria-label={lang === "en" ? "Contact the shop" : "تواصل مع المحل"} className="flex flex-wrap justify-center gap-3 px-5">
      {links.map((l) => (
        <a
          key={l.key}
          href={l.href}
          target={l.key === "phone" ? undefined : "_blank"}
          rel="noopener noreferrer"
          className="flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-night hover:bg-sun"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            {GLYPH[l.key]}
          </svg>
          {l.label}
        </a>
      ))}
    </nav>
  );
}
