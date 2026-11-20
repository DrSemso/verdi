import Link from "next/link";
import { requireAdmin, dateTime, type OrderRow } from "@/lib/admin";
import { rsd } from "@/lib/format";

type Customer = { key: string; name: string; phone: string; email?: string; city: string; orders: number; total: number; last: string; lastId: number };

export default async function Kupci({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { sb } = await requireAdmin();
  const { data } = await sb.from("orders").select("id,created_at,status,customer,total").order("created_at", { ascending: false }).limit(5000);
  const map = new Map<string, Customer>();
  for (const o of (data ?? []) as Pick<OrderRow, "id" | "created_at" | "status" | "customer" | "total">[]) {
    const key = o.customer.phone.replace(/\D/g, "").replace(/^381/, "0") || o.customer.email || String(o.id);
    const c = map.get(key);
    const counted = !["otkazana", "vracena"].includes(o.status);
    if (c) {
      c.orders += 1;
      if (counted) c.total += o.total;
    } else {
      map.set(key, { key, name: o.customer.name, phone: o.customer.phone, email: o.customer.email, city: o.customer.city, orders: 1, total: counted ? o.total : 0, last: o.created_at, lastId: o.id });
    }
  }
  const term = (q ?? "").toLowerCase().trim();
  const list = [...map.values()].filter((c) => !term || `${c.name} ${c.phone} ${c.email ?? ""} ${c.city}`.toLowerCase().includes(term));

  return (
    <>
      <div className="adm-head">
        <h1>
          Kupci <span className="muted adm-count">{map.size}</span>
        </h1>
      </div>
      <form className="adm-filters">
        <input name="q" defaultValue={q} placeholder="Ime, telefon, email ili grad…" />
        <button className="btn btn-outline">Traži</button>
      </form>
      {!list.length ? (
        <p className="adm-empty">{term ? "Nema kupaca za ovu pretragu." : "Još nema kupaca. Pojaviće se ovde posle prve porudžbine."}</p>
      ) : (
        <div className="adm-table">
          <table>
            <thead>
              <tr>
                <th>Kupac</th>
                <th>Kontakt</th>
                <th>Grad</th>
                <th className="r">Porudžbina</th>
                <th className="r">Ukupno</th>
                <th>Poslednja</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.key}>
                  <td>{c.name}</td>
                  <td>
                    <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>
                    {c.email && <div className="muted">{c.email}</div>}
                  </td>
                  <td>{c.city}</td>
                  <td className="r">{c.orders}</td>
                  <td className="r nowrap">{rsd(c.total)}</td>
                  <td className="nowrap">
                    <Link href={`/admin/porudzbine/${c.lastId}`} className="adm-link">
                      {dateTime(c.last)}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
