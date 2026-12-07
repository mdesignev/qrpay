import QRCode from "qrcode";

/** SVG QR code. Error correction "H" (30%) leaves room for a centred logo. */
export async function qrSvg(text: string, dark = "#0B1A8C", light = "#FFFFFF") {
  return QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 1,
    color: { dark, light },
  });
}

/** Payment-page URL encoded in a merchant's QR. `src=qr` separates scans from shared links. */
export function payUrl(base: string, slug: string) {
  return `${base}/${slug}?src=qr`;
}
