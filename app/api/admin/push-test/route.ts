import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { notifyAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

// Probna notifikacija na sve uređaje admina.
export async function POST() {
  await requireAdmin();
  await notifyAdmins({ title: "Verdi admin", body: "Notifikacije rade. Ovako će izgledati obaveštenje o novoj porudžbini.", url: "/admin" });
  return NextResponse.json({ ok: true });
}
