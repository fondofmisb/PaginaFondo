import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

/** Tarea diaria (Vercel Cron): consulta la base para que Supabase gratis no pause el proyecto por inactividad. */
export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { error } = await createServiceClient().from("settings").select("id").limit(1);
  return NextResponse.json({ ok: !error, at: new Date().toISOString() });
}
