"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn, inputCls } from "@/components/ui";

/** Campo de contraseña con botón para mostrar u ocultar lo escrito. */
export function PasswordInput({ className, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={cn(inputCls, "pr-11", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible}
        title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-ink cursor-pointer"
      >
        <Icon size={18} aria-hidden />
      </button>
    </div>
  );
}
