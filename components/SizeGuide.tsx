"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MATRIX_HEIGHTS, MATRIX_WEIGHTS, parseMatrix, type Variant } from "@/lib/products";

export default function SizeGuide({ matrix, variants, onPick, onClose }: { matrix: string | null; variants: Variant[]; onPick: (size: string) => void; onClose: () => void }) {
  const rows = parseMatrix(matrix);
  const [h, setH] = useState<number | null>(null);
  const [w, setW] = useState<number | null>(null);
  const stock = (s: string) => variants.find((v) => v.size === s)?.stock ?? 0;
  const pick = h !== null && w !== null && rows ? rows[h]?.[w] || "" : "";

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label="Tabela veličina" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="Zatvori">
          ×
        </button>
        <h2>Koji je moj broj?</h2>
        {rows ? (
          <>
            <p className="muted">Izaberi visinu i kilažu, a predlog veličine se pojavljuje ispod.</p>
            <p className="sg-lab">Visina (cm)</p>
            <div className="sg-opts">
              {MATRIX_HEIGHTS.map((x, k) => (
                <button key={x} className={h === k ? "on" : ""} onClick={() => setH(k)}>
                  {x}
                </button>
              ))}
            </div>
            <p className="sg-lab">Kilaža (kg)</p>
            <div className="sg-opts">
              {MATRIX_WEIGHTS.map((x, k) => (
                <button key={x} className={w === k ? "on" : ""} onClick={() => setW(k)}>
                  {x}
                </button>
              ))}
            </div>
            <div className="sg-result">
              {h === null || w === null ? (
                "Izaberi visinu i kilažu"
              ) : pick ? (
                <>
                  Predlog: <b>{pick}</b>
                  {stock(pick) > 0 ? (
                    <button className="btn btn-sm" onClick={() => onPick(pick)}>
                      Izaberi {pick}
                    </button>
                  ) : (
                    <span className="muted"> · trenutno rasprodato</span>
                  )}
                </>
              ) : (
                "Za ove mere nemamo predlog. Javi nam se i pomoći ćemo ti."
              )}
            </div>
            <div className="sg-table-wrap">
              <table className="sg-table">
                <thead>
                  <tr>
                    <th>cm / kg</th>
                    {MATRIX_WEIGHTS.map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, ri) => (
                    <tr key={ri}>
                      <th>{MATRIX_HEIGHTS[ri]}</th>
                      {MATRIX_WEIGHTS.map((_, ci) => {
                        const s = r[ci] || "";
                        const hit = ri === h && ci === w;
                        return (
                          <td key={ci} className={`${hit ? "hit" : ""}${s && !stock(s) ? " out" : ""}`}>
                            {s ? (
                              <button disabled={!stock(s)} onClick={() => onPick(s)}>
                                {s}
                              </button>
                            ) : (
                              "·"
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">Dodirni veličinu u tabeli da je izabereš. Precrtano je trenutno rasprodato. Zbog razlika u građi preporuka može varirati.</p>
          </>
        ) : (
          <>
            <p>Za ovaj model još nemamo tabelu. Evo šta je dovoljno da izmeriš:</p>
            <dl className="sg-measure">
              <dt>Obim grudi</dt>
              <dd>Najšira tačka, metar vodoravno, ruke opuštene.</dd>
              <dt>Obim struka</dt>
              <dd>Najtanja tačka trupa, oko 2 do 3 cm iznad pupka.</dd>
              <dt>Obim bokova</dt>
              <dd>Najšira tačka preko zadnjice.</dd>
            </dl>
            <p>Ako si između dve veličine, kod slim fit krojeva uzmi veću.</p>
          </>
        )}
        <p className="sg-more">
          <Link href="/vodic-za-velicine" onClick={onClose}>
            Detaljan vodič kroz merenje →
          </Link>
        </p>
      </div>
    </div>
  );
}
