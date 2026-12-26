"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";
import { applyConsent } from "@/lib/pixel";
import { TRACKING_KEY, trackingOn } from "@/lib/tracking";

const CHOICE = "verdi-kolacici-v1";
const OPEN = "verdi-kolacici-otvori";

/** Skripta za merenje i traka za saglasnost. Piksel i alat čekaju izbor posetioca. */
export default function Tracking() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!trackingOn) return;
    let choice: string | null = null;
    try {
      choice = localStorage.getItem(CHOICE);
    } catch {}
    if (choice) applyConsent(choice === "da");
    else setOpen(true);
    const show = () => setOpen(true);
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);

  if (!trackingOn) return null;

  const choose = (granted: boolean) => {
    try {
      localStorage.setItem(CHOICE, granted ? "da" : "ne");
    } catch {}
    applyConsent(granted);
    setOpen(false);
  };

  return (
    <>
      <Script src="/api/merenje/t.js" data-endpoint="/api/merenje" data-key={TRACKING_KEY} data-auto="false" strategy="afterInteractive" />
      {open && (
        <section className="cookie-bar" aria-label="Kolačići">
          <p>
            Uz tvoj pristanak merimo koji oglasi dovode kupce i te podatke šaljemo kompaniji Meta. Sajt radi isto i bez toga.{" "}
            <Link href="/politika-privatnosti">Više o tome</Link>
          </p>
          <div>
            <button type="button" className="btn btn-outline" onClick={() => choose(false)}>
              Odbijam
            </button>
            <button type="button" className="btn btn-outline" onClick={() => choose(true)}>
              Prihvatam
            </button>
          </div>
        </section>
      )}
    </>
  );
}

/** Dugme u podnožju: saglasnost mora da se povuče lako kao što je data. */
export function CookieSettings() {
  if (!trackingOn) return null;
  return (
    <>
      {" · "}
      <button type="button" className="foot-cookies" onClick={() => window.dispatchEvent(new Event(OPEN))}>
        Podešavanja kolačića
      </button>
    </>
  );
}
