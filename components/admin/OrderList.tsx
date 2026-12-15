import Link from "next/link";
import { dateTime, statusLabel, type OrderRow } from "@/lib/admin";
import { rsd } from "@/lib/format";

export function StatusPill({ status }: { status: string }) {
  const s = statusLabel(status);
  return <span className={`adm-pill ${s.tone}`}>{s.label}</span>;
}

export default function OrderList({ orders, thumbs = {} }: { orders: OrderRow[]; thumbs?: Record<string, string> }) {
  if (!orders.length) return <p className="adm-empty">Još nema porudžbina.</p>;
  return (
    <div className="adm-table">
      <table>
        <thead>
          <tr>
            <th>Broj</th>
            <th className="hide-m">Datum</th>
            <th>Proizvodi</th>
            <th>Kupac</th>
            <th className="hide-m">Grad</th>
            <th className="r">Iznos</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <Link href={`/admin/porudzbine/${o.id}`} className="adm-link">
                  {o.number}
                </Link>
                <small className="show-m">{dateTime(o.created_at)}</small>
              </td>
              <td className="nowrap hide-m">{dateTime(o.created_at)}</td>
              <td>
                <div className="adm-thumbs">
                  {(o.items || []).slice(0, 4).map((i, k) =>
                    thumbs[i.slug] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={k} src={thumbs[i.slug]} alt={i.name} title={`${i.name} · ${i.size ?? ""} × ${i.qty}`} className="adm-thumb" loading="lazy" />
                    ) : null,
                  )}
                </div>
                <small>{(o.items || []).reduce((s, i) => s + i.qty, 0)} kom</small>
              </td>
              <td>
                {o.customer?.name}
                <small>{o.customer?.phone}</small>
                <small className="show-m">{o.customer?.city}</small>
              </td>
              <td className="hide-m">{o.customer?.city}</td>
              <td className="r nowrap">{rsd(o.total)}</td>
              <td>
                <StatusPill status={o.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
