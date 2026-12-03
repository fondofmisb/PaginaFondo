import type { SupabaseClient } from "@supabase/supabase-js";

/** Enlaces temporales (1 hora) para ver comprobantes y soportes privados. */
export async function signedUrls(supabase: SupabaseClient, bucket: string, paths: (string | null | undefined)[]) {
  const clean = [...new Set(paths.filter((p): p is string => !!p && p.includes("/")))];
  if (!clean.length) return {} as Record<string, string>;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(clean, 3600);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path!, d.signedUrl as string])) as Record<string, string>;
}
