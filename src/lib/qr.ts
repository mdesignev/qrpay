import QRCode from "qrcode";

/** SVG QR code. Error correction "Q" leaves room for a centred logo. */
export async function qrSvg(text: string, dark = "#0B1230", light = "#FFFFFF") {
  return QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "Q",
    margin: 1,
    color: { dark, light },
  });
}

/** Payment-page URL encoded in a merchant's QR. `src=qr` separates scans from shared links. */
export function payUrl(base: string, slug: string) {
  return `${base}/${slug}?src=qr`;
}
