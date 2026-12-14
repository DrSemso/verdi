"use client";

import { useEffect, useState } from "react";
import { browserSupabase } from "@/lib/supabase-browser";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

function b64ToBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

// Registruje service worker i uključuje push obaveštenja o novim porudžbinama.
export default function PushToggle({ email }: { email: string }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
      if (!("serviceWorker" in navigator)) return setState("unsupported");
      const reg = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" });
      if (!("PushManager" in window) || !KEY) return setState(ios && !standalone ? "ios-install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function enable() {
    setBusy(true);
    setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(KEY) }));
      const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const { error } = await browserSupabase().from("push_subs").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, email });
      if (error) throw error;
      setState("on");
      await fetch("/api/admin/push-test", { method: "POST" });
      setMsg("Poslata je probna notifikacija.");
    } catch {
      setMsg("Nije uspelo. Pokušaj ponovo.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await browserSupabase().from("push_subs").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
    setMsg("");
    setBusy(false);
  }

  if (state === "loading" || state === "unsupported") return null;
  return (
    <div className="adm-push">
      {state === "ios-install" && <span>Za notifikacije na iPhone-u: Podeli → „Dodaj na početni ekran”, pa otvori admin sa ikonice.</span>}
      {state === "denied" && <span>Notifikacije su blokirane u podešavanjima browsera za ovaj sajt.</span>}
      {state === "off" && (
        <button disabled={busy} onClick={enable}>
          🔔 Uključi notifikacije
        </button>
      )}
      {state === "on" && (
        <>
          <span>🔔 Notifikacije uključene</span>
          <button disabled={busy} onClick={disable}>
            Isključi
          </button>
        </>
      )}
      {msg && <span>{msg}</span>}
    </div>
  );
}
