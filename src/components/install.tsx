"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "./ui";

type BIPEvent = Event & { prompt: () => Promise<void> };

/** Instalar la página como app. En iPhone se explica cómo hacerlo desde Safari. */
export function InstallButton() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const installed = useSyncExternalStore(() => () => {}, () => window.matchMedia("(display-mode: standalone)").matches, () => false);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (installed) return <p className="text-sm text-muted">Ya tienes el FMISB instalado en este dispositivo.</p>;
  if (evt) return <Button onClick={() => evt.prompt()}>Instalar FMISB</Button>;
  return <p className="text-sm text-muted">En iPhone: abre esta página en Safari, toca Compartir y luego “Agregar a inicio”. En Android: menú ⋮ de Chrome y “Instalar app”.</p>;
}
