import "server-only";
import { currentUser } from "./auth";
import { db } from "./db";
import { publicUrl, saveFile, signedUrl, type Bucket } from "./files";

/**
 * The handle server code uses: database access as the signed-in merchant (or as an anonymous payer
 * when nobody is signed in) plus file storage on the server's disk.
 */
export async function createClient() {
  const user = await currentUser();
  const d = db(user?.id ?? null);
  return {
    user,
    from: d.from,
    rpc: d.rpc,
    storage: {
      from: (bucket: Bucket) => ({
        // Options kept for call-site compatibility; files are always replaced and typed by their bytes.
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        async upload(p: string, file: File, _opts?: { upsert?: boolean; contentType?: string }) {
          try {
            await saveFile(bucket, p, file);
            return { error: null };
          } catch (e) {
            return { error: { message: String(e) } };
          }
        },
        getPublicUrl: (p: string) => ({ data: { publicUrl: publicUrl(bucket, p) } }),
        async createSignedUrls(paths: string[], seconds: number) {
          return { data: paths.map((p) => ({ path: p, signedUrl: signedUrl(bucket, p, seconds) })), error: null };
        },
      }),
    },
  };
}
