"use client";

import { posterOf, small } from "@/lib/format";

/** U listi medija video se označava prefiksom "video:". */
export const VIDEO_PREFIX = "video:";
export const isVideo = (m: string) => m.startsWith(VIDEO_PREFIX);

/** Naslovna slika ostaje prva (brzo učitavanje), video ide odmah posle nje. */
export function withVideo(images: string[], video?: string | null) {
  if (!video) return images;
  return [images[0], VIDEO_PREFIX + video, ...images.slice(1)];
}

/**
 * Video se ne učitava dok kupac ne dođe do njega (element se pravi tek kad je
 * slajd aktivan), pa ne usporava otvaranje stranice.
 */
export function MainMedia({ m, alt, onZoom, priority }: { m: string; alt: string; onZoom?: () => void; priority?: boolean }) {
  if (isVideo(m)) {
    const src = m.slice(VIDEO_PREFIX.length);
    return <video key={src} src={src} poster={posterOf(src)} autoPlay muted loop playsInline controls preload="metadata" className="media-video" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={m} alt={alt} fetchPriority={priority ? "high" : undefined} width={900} height={1200} onClick={onZoom} />;
}

export function ThumbMedia({ m }: { m: string }) {
  if (isVideo(m)) {
    return (
      <span className="thumb-video">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={posterOf(m.slice(VIDEO_PREFIX.length))} alt="" loading="lazy" />
        <span className="play" aria-hidden>
          ▶
        </span>
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={small(m)} alt="" loading="lazy" />;
}
