"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function vote(fd: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  await supabase.from("poll_votes").insert({ poll_id: String(fd.get("poll")), member_id: data!.claims.sub, choice: fd.get("choice") === "si" });
  revalidatePath("/votaciones");
}
