"use client";

import imageCompression from "browser-image-compression";
import { createClient } from "@/lib/supabase/client";

/** Comprime fotos (máx. ~400 KB) y sube el archivo. Devuelve la ruta guardada. */
export async function uploadFile(bucket: "comprobantes" | "soportes" | "votaciones", folder: string, file: File) {
  let body: File | Blob = file;
  let ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  if (file.type.startsWith("image/")) {
    body = await imageCompression(file, { maxSizeMB: 0.4, maxWidthOrHeight: 1800, useWebWorker: true, fileType: "image/jpeg" });
    ext = "jpg";
  } else if (file.type !== "application/pdf") {
    throw new Error("Solo se aceptan fotos o PDF.");
  }
  if (body.size > 5 * 1024 * 1024) throw new Error("El archivo pesa más de 5 MB.");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: ext === "jpg" ? "image/jpeg" : file.type });
  if (error) throw new Error("No se pudo subir el archivo. Intenta de nuevo.");
  return path;
}
