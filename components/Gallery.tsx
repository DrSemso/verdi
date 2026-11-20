"use client";

import { useEffect, useRef, useState } from "react";
import { IconZoom } from "./Icons";
import { small } from "@/lib/format";

export default function Gallery({ images, name, badge }: { images: string[]; name: string; badge?: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const touch = useRef<number | null>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const n = images.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => setI(0), [images]);

  useEffect(() => {
    thumbs.current?.querySelector<HTMLElement>(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [i]);

  useEffect(() => {
    if (!zoom) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touch.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current === null) return;
      const dx = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      touch.current = null;
    },
  };

  return (
    <div className="gallery">
      {n > 1 && (
        <div className="g-thumbs" ref={thumbs}>
          {images.map((src, k) => (
            <button key={src + k} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={`Slika ${k + 1}`}>
              <img src={small(src)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="g-main" {...swipe}>
        {badge && <span className="tag sale g-badge">{badge}</span>}
        <img src={images[i]} alt={i === 0 ? name : `${name}, slika ${i + 1}`} fetchPriority="high" width={900} height={1200} onClick={() => setZoom(true)} />
        {n > 1 && (
          <>
            <button className="g-nav prev" onClick={() => go(-1)} aria-label="Prethodna slika">
              ‹
            </button>
            <button className="g-nav next" onClick={() => go(1)} aria-label="Sledeća slika">
              ›
            </button>
            <span className="g-count">
              {i + 1} / {n}
            </span>
          </>
        )}
        <button className="g-zoom" onClick={() => setZoom(true)} aria-label="Uvećaj sliku">
          <IconZoom />
        </button>
      </div>

      {zoom && (
        <div className="lightbox" role="dialog" aria-label={name} {...swipe}>
          <button className="lb-close" onClick={() => setZoom(false)} aria-label="Zatvori">
            ×
          </button>
          <img src={images[i]} alt={name} />
          {n > 1 && (
            <>
              <button className="g-nav prev" onClick={() => go(-1)} aria-label="Prethodna slika">
                ‹
              </button>
              <button className="g-nav next" onClick={() => go(1)} aria-label="Sledeća slika">
                ›
              </button>
              <span className="g-count">
                {i + 1} / {n}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
