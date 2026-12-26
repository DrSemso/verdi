"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { PIXEL_ID, track, trackPage } from "@/lib/pixel";
import { trackingOn } from "@/lib/tracking";

export default function MetaPixel() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (trackingOn) return trackPage();
    // Prvi PageView šalje init skripta, ostali su klijentske navigacije
    if (first.current) {
      first.current = false;
      return;
    }
    const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
    fbq?.("track", "PageView");
  }, [path]);
  if (!PIXEL_ID || trackingOn) return null;
  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
    </Script>
  );
}

/** ViewContent za stranicu proizvoda ili landing. */
export function TrackView({ ids, value, name }: { ids: string[]; value: number; name: string }) {
  const key = ids.join(",");
  useEffect(() => {
    // malo sačekaj da se pixel učita
    const t = setTimeout(() => track("ViewContent", { content_ids: ids, value, content_name: name }), trackingOn ? 0 : 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
