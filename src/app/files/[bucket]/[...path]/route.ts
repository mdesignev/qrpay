import { BUCKETS, checkSignature, readStored, type Bucket } from "@/lib/files";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" };

/** Serves uploaded files: logos and catalog photos publicly, transfer proofs only with a valid signed link. */
export async function GET(req: Request, ctx: RouteContext<"/files/[bucket]/[...path]">) {
  const { bucket, path } = await ctx.params;
  if (!BUCKETS.includes(bucket as Bucket)) return new Response("Not found", { status: 404 });
  const p = path.join("/");
  if (bucket === "proofs") {
    const u = new URL(req.url);
    if (!checkSignature(bucket, p, u.searchParams.get("exp"), u.searchParams.get("sig"))) {
      return new Response("Forbidden", { status: 403 });
    }
  }
  try {
    const body = await readStored(bucket as Bucket, p);
    const ext = p.split(".").pop()?.toLowerCase() ?? "";
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": bucket === "proofs" ? "private, no-store" : "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
