"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/upload";

export function NewPollForm() {
  const router = useRouter();
  const [imgMode, setImgMode] = useState<"subir" | "enlace">("subir");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true); setMsg(null);
    try {
      const file = fd.get("image") as File | null;
      const image_path = imgMode === "subir" && file && file.size ? await uploadFile("votaciones", "propuestas", file) : null;
      const image_url = imgMode === "enlace" ? String(fd.get("image_url") ?? "").trim() || null : null;
      const link = String(fd.get("link_url") ?? "").trim();
      if (link && !/^https?:\/\//.test(link)) throw new Error("El enlace debe empezar por https://");
      if (image_url && !/^https?:\/\//.test(image_url)) throw new Error("El enlace de la imagen debe empezar por https://");
      const closes = new Date(String(fd.get("closes_at")));
      const { error } = await createClient().from("polls").insert({
        question: String(fd.get("question")).trim(), description: String(fd.get("description") ?? "").trim() || null,
        image_path, image_url, link_url: link || null, closes_at: closes.toISOString(),
      });
      if (error) throw new Error(error.message);
      setMsg({ tone: "ok", text: "Votación abierta. Los socios ya pueden votar." });
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) { setMsg({ tone: "bad", text: (err as Error).message }); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label="Pregunta"><input name="question" required placeholder="¿Invertimos $5.000.000 en un CDT a 6 meses?" className={inputCls} /></Field>
      <Field label="Detalle (opcional)"><textarea name="description" rows={3} className={inputCls} /></Field>
      <div className="flex flex-col gap-1 text-sm">
        <span className="font-semibold">Imagen</span>
        <div className="flex gap-2">{(["subir", "enlace"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setImgMode(m)} className={`px-3 py-1.5 rounded-lg border text-sm cursor-pointer ${imgMode === m ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line"}`}>
            {m === "subir" ? "Subir imagen" : "Pegar enlace de imagen"}</button>))}</div>
        {imgMode === "subir" ? <input name="image" type="file" accept="image/*" className={inputCls} /> : <input name="image_url" type="url" placeholder="https://…/imagen.jpg" className={inputCls} />}
      </div>
      <Field label="Enlace con más información (opcional)"><input name="link_url" type="url" placeholder="https://…" className={inputCls} /></Field>
      <Field label="Cierra"><input name="closes_at" type="datetime-local" required className={inputCls} /></Field>
      <p className="text-xs text-muted">Votan solo los socios, un voto por persona. Se aprueba con más de la mitad de los socios.</p>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Button disabled={busy}>Abrir votación</Button>
    </form>
  );
}
