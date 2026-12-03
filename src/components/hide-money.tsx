"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

const KEY = "fmisb-hide";
const listeners = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };

/** Botón del ojo: oculta las cifras con la clase .money (se recuerda en este dispositivo). */
export function HideMoneyToggle() {
  const hidden = useSyncExternalStore(subscribe, read, () => false);
  useEffect(() => { document.documentElement.classList.toggle("hide-money", hidden); }, [hidden]);
  const toggle = () => {
    try { localStorage.setItem(KEY, hidden ? "0" : "1"); } catch {}
    listeners.forEach((l) => l());
  };
  return (
    <button onClick={toggle} aria-label={hidden ? "Mostrar saldos" : "Ocultar saldos"} className="p-2 rounded-lg text-muted hover:bg-soft cursor-pointer">
      {hidden ? <EyeOff size={20} /> : <Eye size={20} />}
    </button>
  );
}
