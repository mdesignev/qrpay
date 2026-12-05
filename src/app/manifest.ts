import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QRPAY",
    short_name: "QRPAY",
    description: "كل محافظك في كود واحد",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F3F5FF",
    theme_color: "#0B1230",
    lang: "ar",
    dir: "rtl",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
