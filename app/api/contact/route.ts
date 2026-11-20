import { NextResponse } from "next/server";
import { adminEmails, esc, hasMail, sendMail } from "@/lib/server";

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (clip(b.website, 100)) return NextResponse.json({ ok: true }); // bot
  const name = clip(b.name, 120);
  const contact = clip(b.contact, 160);
  const message = clip(b.message, 4000);
  if (name.length < 2 || contact.length < 5 || message.length < 5) return NextResponse.json({ error: "Popuni ime, kontakt i poruku." }, { status: 400 });
  if (!hasMail) return NextResponse.json({ error: "Slanje poruka se upravo podešava. Pokušaj malo kasnije." }, { status: 503 });
  const ok = await sendMail(
    adminEmails(),
    `Poruka sa sajta: ${name}`,
    `<p style="font-family:Arial,sans-serif;font-size:14px"><b>${esc(name)}</b> (${esc(contact)})</p><p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(message)}</p>`,
    contact.includes("@") ? contact : undefined,
  );
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Poruka nije poslata. Pokušaj ponovo." }, { status: 502 });
}
