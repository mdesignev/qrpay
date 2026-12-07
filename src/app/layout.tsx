import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "QRPAY — كل محافظك في كود واحد",
    template: "%s · QRPAY",
  },
  description:
    "صفحة دفع وQR واحد بهوية البيزنس، فيه InstaPay وفودافون كاش وأورانج كاش واتصالات كاش. الفلوس بتروح مباشرةً لحسابك.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "QRPAY", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0b1a8c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
