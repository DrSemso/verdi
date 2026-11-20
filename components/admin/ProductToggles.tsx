"use client";

import { useState, useTransition } from "react";
import { quickUpdate, setVariantStock } from "@/app/admin/actions";

type Flags = { active: boolean; featured: boolean };

const LABELS: { key: keyof Flags; on: string; off: string }[] = [
  { key: "active", on: "Vidljiv", off: "Skriven" },
  { key: "featured", on: "Izdvojen", off: "Izdvoji" },
];

export default function ProductToggles({ id, variants, ...init }: { id: number; variants: { size: string; stock: number }[] } & Flags) {
  const [f, setF] = useState<Flags>(init);
  const [vs, setVs] = useState(variants);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState(false);
  const total = vs.reduce((s, v) => s + v.stock, 0);
  return (
    <div className="adm-toggles">
      <button type="button" className={`adm-tog adm-stock-pill${total === 0 ? " warn" : vs.some((v) => v.stock === 0) ? " low" : ""}`} onClick={() => setOpen((o) => !o)} title="Zaliha po veličinama">
        {total === 0 ? "Rasprodato" : `${total} kom`} ▾
      </button>
      {LABELS.map((l) => (
        <button
          key={l.key}
          type="button"
          disabled={pending}
          className={`adm-tog${f[l.key] ? " on" : ""}`}
          onClick={() =>
            start(async () => {
              const next = !f[l.key];
              setErr(false);
              try {
                await quickUpdate(id, { [l.key]: next });
                setF((s) => ({ ...s, [l.key]: next }));
              } catch {
                setErr(true);
              }
            })
          }
        >
          {f[l.key] ? l.on : l.off}
        </button>
      ))}
      {open && (
        <div className="adm-vstock">
          {vs.map((v) => (
            <label key={v.size}>
              <span>{v.size}</span>
              <input
                inputMode="numeric"
                defaultValue={v.stock}
                onBlur={(e) => {
                  const n = Number(e.target.value.replace(/\D/g, "")) || 0;
                  if (n === v.stock) return;
                  start(async () => {
                    setErr(false);
                    try {
                      await setVariantStock(id, v.size, n);
                      setVs((s) => s.map((x) => (x.size === v.size ? { ...x, stock: n } : x)));
                    } catch {
                      setErr(true);
                    }
                  });
                }}
              />
            </label>
          ))}
        </div>
      )}
      {err && <span className="form-err">Nije sačuvano</span>}
    </div>
  );
}
