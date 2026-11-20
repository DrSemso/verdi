"use client";

import { useState } from "react";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", contact: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [err, setErr] = useState("");

  return state === "ok" ? (
    <p className="adm-ok">Hvala! Poruka je poslata, javljamo ti se uskoro.</p>
  ) : (
    <form
      className="contact-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setErr("");
        try {
          const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || "");
          setState("ok");
        } catch (x) {
          setErr(x instanceof Error && x.message ? x.message : "Poruka nije poslata. Pokušaj ponovo.");
          setState("err");
        }
      }}
    >
      <div className="field">
        <label htmlFor="c-name">Ime</label>
        <input id="c-name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="c-contact">Email ili telefon</label>
        <input id="c-contact" required value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="c-msg">Poruka</label>
        <textarea id="c-msg" required rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      </div>
      <input className="hp" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} aria-hidden />
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-cta" disabled={state === "busy"}>
        {state === "busy" ? "Šaljem…" : "Pošalji poruku"}
      </button>
    </form>
  );
}
