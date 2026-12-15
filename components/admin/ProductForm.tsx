"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteProduct, saveProduct, type ProductInput } from "@/app/admin/actions";
import { browserSupabase } from "@/lib/supabase-browser";
import { posterOf } from "@/lib/format";

type Cat = { slug: string; name: string };

/** Smanji sliku na najviše `max` px i pretvori u WebP pre slanja. */
async function toWebp(file: File, max = 1800): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("webp"))), "image/webp", 0.88));
}

const MAX_VIDEO_MB = 50;

/** Proveri da li browser može da pusti video i izvuci prvi kadar kao poster (WebP). */
function videoPoster(file: File): Promise<{ poster: Blob; seconds: number }> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    const fail = () => {
      URL.revokeObjectURL(url);
      rej(new Error("format"));
    };
    v.onerror = fail;
    v.onloadeddata = () => {
      v.currentTime = Math.min(0.5, (v.duration || 1) / 4);
    };
    v.onseeked = () => {
      if (!v.videoWidth) return fail();
      const scale = Math.min(1, 1200 / Math.max(v.videoWidth, v.videoHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(v.videoWidth * scale);
      c.height = Math.round(v.videoHeight * scale);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(
        (b) => {
          URL.revokeObjectURL(url);
          if (b) res({ poster: b, seconds: v.duration });
          else rej(new Error("poster"));
        },
        "image/webp",
        0.82,
      );
    };
  });
}

const PRESETS: { label: string; sizes: string[] }[] = [
  { label: "S–XXL", sizes: ["S", "M", "L", "XL", "XXL"] },
  { label: "M–XXXL", sizes: ["M", "L", "XL", "XXL", "XXXL"] },
  { label: "30–38", sizes: ["30", "31", "32", "33", "34", "36", "38"] },
];

export default function ProductForm({ categories, groups, initial, siblings = [] }: { categories: Cat[]; groups: string[]; initial: ProductInput | null; siblings?: string[] }) {
  const router = useRouter();
  const [f, setF] = useState<ProductInput>(
    initial ? { ...initial, samePrice: siblings.length > 0, sameDescription: false } : { name: "", category: categories[0].slug, color: "", groupKey: "", price: 0, regularPrice: null, description: "", images: [], video: null, sizeMatrix: "", badge: "", active: true, featured: false, variants: [] },
  );
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(0);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [vidBusy, setVidBusy] = useState(false);

  async function uploadVideo(file: File | undefined) {
    if (!file) return;
    setErr("");
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setErr(`Video je veći od ${MAX_VIDEO_MB} MB. Skrati ga ili izvezi u manjoj rezoluciji (npr. 1080p).`);
      return;
    }
    setVidBusy(true);
    try {
      const { poster } = await videoPoster(file).catch(() => {
        throw new Error("Ovaj video ne može da se pusti u browseru (verovatno HEVC sa iPhone-a). Izvezi ga kao MP4 (H.264), npr. preuzmi reel sa Instagrama, pa probaj ponovo.");
      });
      const sb = browserSupabase();
      const ext = /webm$/i.test(file.type) ? "webm" : "mp4";
      const path = `video/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from("products").upload(path, file, { contentType: ext === "webm" ? "video/webm" : "video/mp4", cacheControl: "31536000" });
      if (up.error) throw new Error("Video nije otpremljen. Probaj ponovo.");
      const url = sb.storage.from("products").getPublicUrl(path).data.publicUrl;
      await sb.storage.from("products").upload(posterOf(path), poster, { contentType: "image/webp", cacheControl: "31536000" });
      set("video", url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Video nije otpremljen.");
    }
    setVidBusy(false);
    if (videoRef.current) videoRef.current.value = "";
  }
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((s) => ({ ...s, [k]: v }));

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setErr("");
    const sb = browserSupabase();
    const list = Array.from(files);
    setUploading(list.length);
    const urls: string[] = [];
    for (const file of list) {
      try {
        const blob = await toWebp(file);
        const id = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}`;
        const path = `${id}.webp`;
        const { error } = await sb.storage.from("products").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (error) throw error;
        // Manja verzija za kartice i sličice
        await sb.storage.from("products").upload(`${id}-m.webp`, await toWebp(file, 720), { contentType: "image/webp", cacheControl: "31536000" });
        urls.push(sb.storage.from("products").getPublicUrl(path).data.publicUrl);
      } catch {
        setErr(`Slika "${file.name}" nije otpremljena. Probaj ponovo ili sa manjom slikom.`);
      }
      setUploading((n) => n - 1);
    }
    setF((s) => ({ ...s, images: [...s.images, ...urls] }));
    if (fileRef.current) fileRef.current.value = "";
  }

  const move = (i: number, d: number) =>
    setF((s) => {
      const a = [...s.images];
      const j = i + d;
      if (j < 0 || j >= a.length) return s;
      [a[i], a[j]] = [a[j], a[i]];
      return { ...s, images: a };
    });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    start(async () => {
      const r = await saveProduct(f);
      if (!r.ok) return setErr(r.error);
      router.replace(`/admin/proizvodi/${r.id}?sacuvano`);
      router.refresh();
    });
  }

  return (
    <form className="adm-pform" onSubmit={submit}>
      <section className="adm-box">
        <div className="field">
          <label htmlFor="name">Naziv</label>
          <input id="name" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="npr. Muška komplet trenerka V" />
        </div>
        <div className="adm-row3">
          <div className="field">
            <label htmlFor="cat">Kategorija</label>
            <select id="cat" value={f.category} onChange={(e) => set("category", e.target.value)}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="price">Cena (RSD)</label>
            <input id="price" inputMode="numeric" value={f.price || ""} onChange={(e) => set("price", Number(e.target.value.replace(/\D/g, "")))} />
          </div>
          <div className="field">
            <label htmlFor="old">Stara cena (za akciju)</label>
            <input id="old" inputMode="numeric" value={f.regularPrice ?? ""} placeholder="prazno = nije na akciji" onChange={(e) => set("regularPrice", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} />
          </div>
        </div>
        {siblings.length > 0 && (
          <div className="adm-checks adm-same">
            <label>
              <input type="checkbox" checked={!!f.samePrice} onChange={(e) => set("samePrice", e.target.checked)} /> Ista cena i stara cena za sve boje ovog modela ({siblings.join(", ")})
            </label>
          </div>
        )}
        <div className="field">
          <label htmlFor="desc">Opis</label>
          <textarea id="desc" rows={10} value={f.description} onChange={(e) => set("description", e.target.value)} />
          <small className="muted">Novi red = novi pasus. Može i &lt;strong&gt;podebljano&lt;/strong&gt;.</small>
        </div>
        {siblings.length > 0 && (
          <div className="adm-checks adm-same">
            <label>
              <input type="checkbox" checked={!!f.sameDescription} onChange={(e) => set("sameDescription", e.target.checked)} /> Isti opis za sve boje ovog modela
            </label>
          </div>
        )}
        <div className="adm-checks">
          <label>
            <input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} /> Vidljiv u prodavnici
          </label>
          <label>
            <input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} /> Izdvajamo (ide napred i na početnu)
          </label>
        </div>
      </section>

      <section className="adm-box">
        <h2>Boja i model</h2>
        <p className="muted adm-hint">Svaka boja je poseban proizvod. Proizvodi sa istim modelom se na sajtu povezuju krugovima boja.</p>
        <div className="adm-row3">
          <div className="field">
            <label htmlFor="color">Boja</label>
            <input id="color" value={f.color} onChange={(e) => set("color", e.target.value)} placeholder="npr. Maslinasta" />
          </div>
          <div className="field">
            <label htmlFor="group">Model (grupa boja)</label>
            <input id="group" list="groups" value={f.groupKey} onChange={(e) => set("groupKey", e.target.value)} placeholder="npr. komplet-trenerka-v" />
            <datalist id="groups">
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="badge">Oznaka</label>
            <select id="badge" value={f.badge} onChange={(e) => set("badge", e.target.value as ProductInput["badge"])}>
              <option value="">Automatski (Novo za najnovije)</option>
              <option value="bestseller">Bestseller</option>
              <option value="novo">Novo</option>
            </select>
          </div>
        </div>
      </section>

      <section className="adm-box">
        <h2>Veličine i zaliha</h2>
        <p className="muted adm-hint">Broj komada se sam umanjuje pri svakoj porudžbini. Veličina sa 0 komada je na sajtu precrtana.</p>
        <div className="adm-sizes">
          {f.variants.map((v, i) => (
            <div key={i} className="adm-size">
              <input aria-label="Veličina" value={v.size} onChange={(e) => set("variants", f.variants.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
              <input
                aria-label="Komada"
                inputMode="numeric"
                value={v.stock}
                onChange={(e) => set("variants", f.variants.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))}
              />
              <span className="muted">kom</span>
              <button type="button" onClick={() => set("variants", f.variants.filter((_, j) => j !== i))} aria-label="Ukloni veličinu">
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="adm-size-add">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => set("variants", [...f.variants, { size: "", stock: 0 }])}>
            + Veličina
          </button>
          {PRESETS.map((pr) => (
            <button
              type="button"
              key={pr.label}
              className="btn btn-outline btn-sm"
              onClick={() => set("variants", [...f.variants, ...pr.sizes.filter((x) => !f.variants.some((v) => v.size === x)).map((x) => ({ size: x, stock: 0 }))])}
            >
              {pr.label}
            </button>
          ))}
        </div>
        <details className="adm-matrix">
          <summary>Tabela veličina (visina × kilaža)</summary>
          <p className="muted adm-hint">
            7 redova za visine 165, 170, 175, 180, 185, 190, 200 cm. U svakom redu 6 veličina odvojenih zarezom, za kilaže 55-65 do 105-110 kg. Prazno polje = nema predloga.
          </p>
          <textarea rows={7} value={f.sizeMatrix} onChange={(e) => set("sizeMatrix", e.target.value)} placeholder={"S,S,M,L,,\nS,M,M,L,XL,\n…"} />
        </details>
      </section>

      <section className="adm-box">
        <h2>Slike</h2>
        <p className="muted adm-hint">Prva slika je naslovna, druga se prikazuje kad se pređe mišem. Najbolje uspravne (3:4).</p>
        <div className="adm-imgs">
          {f.images.map((src, i) => (
            <div key={src} className="adm-img">
              <img src={src} alt="" />
              {i === 0 && <span className="adm-cover">Naslovna</span>}
              <div className="adm-img-ctl">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Levo">
                  ←
                </button>
                <button type="button" onClick={() => set("images", f.images.filter((x) => x !== src))} aria-label="Ukloni">
                  ✕
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === f.images.length - 1} aria-label="Desno">
                  →
                </button>
              </div>
            </div>
          ))}
          <label className="adm-img add">
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
            {uploading ? `Otpremam… (${uploading})` : "+ Dodaj slike"}
          </label>
        </div>
      </section>

      <section className="adm-box">
        <h2>Video</h2>
        <p className="muted adm-hint">
          Jedan kratak video (do {MAX_VIDEO_MB} MB, MP4). Na sajtu ide odmah posle naslovne slike i učitava se tek kad ga kupac otvori, pa ne usporava stranicu.
        </p>
        {f.video ? (
          <div className="adm-video">
            <video src={f.video} poster={posterOf(f.video)} controls muted playsInline preload="none" />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set("video", null)}>
              Ukloni video
            </button>
          </div>
        ) : (
          <label className="btn btn-outline btn-sm">
            <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => uploadVideo(e.target.files?.[0])} />
            {vidBusy ? "Otpremam video…" : "+ Dodaj video"}
          </label>
        )}
      </section>

      {err && <p className="form-err">{err}</p>}
      <div className="adm-actions sticky">
        <button className="btn" disabled={pending || uploading > 0 || vidBusy}>
          {pending ? "Čuvam…" : "Sačuvaj"}
        </button>
        {f.id && (
          <button
            type="button"
            className="btn btn-outline danger"
            disabled={pending}
            onClick={() => {
              if (window.prompt('Proizvod se trajno briše. Upiši "obriši" za potvrdu:')?.trim().toLowerCase() === "obriši") start(() => deleteProduct(f.id!));
            }}
          >
            Obriši
          </button>
        )}
      </div>
    </form>
  );
}
