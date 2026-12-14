import "server-only";
import webpush from "web-push";
import { dbRpc, hasDb } from "@/lib/server";

const PUB = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const PRIV = process.env.VAPID_PRIVATE_KEY || "";

/** Šalje push notifikaciju na sve uređaje na kojima je admin uključio obaveštenja. */
export async function notifyAdmins(payload: { title: string; body: string; url?: string }) {
  if (!PUB || !PRIV || !hasDb) return;
  try {
    webpush.setVapidDetails("https://verdi.rs", PUB, PRIV);
    const subs = (await (await dbRpc("push_list", {})).json()) as { endpoint: string; p256dh: string; auth: string }[];
    const gone: string[] = [];
    await Promise.all(
      subs.map((s) =>
        webpush
          .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 86400, urgency: "high" })
          .catch((e: { statusCode?: number }) => {
            if (e?.statusCode === 404 || e?.statusCode === 410) gone.push(s.endpoint);
            else console.error("push", e);
          })
      )
    );
    if (gone.length) await dbRpc("push_remove", { endpoints: gone });
  } catch (e) {
    console.error("push", e);
  }
}
