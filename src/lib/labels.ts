export const LOAN_STATUS = {
  solicitado: { tone: "warn", label: "En revisión" },
  devuelto: { tone: "warn", label: "Devuelto con cambios" },
  aprobado: { tone: "ok", label: "Activo" },
  negado: { tone: "bad", label: "Negado" },
  pagado: { tone: "neutral", label: "Pagado" },
  cancelado: { tone: "neutral", label: "Cancelado" },
} as const;

export const LOAN_ACTION: Record<string, string> = {
  solicitado: "Solicitud", devuelto: "Devuelto con cambios", aceptado: "Cambios aceptados", aprobado: "Aprobado",
  negado: "Negado", cuota_pagada: "Pago registrado", cancelado: "Cancelado",
};

export const CONTRIB_STATUS = {
  aprobado: { tone: "ok", label: "Aprobado" },
  pendiente: { tone: "warn", label: "Por validar" },
  rechazado: { tone: "bad", label: "Rechazado" },
} as const;

export const MOVEMENT_KIND: Record<string, string> = {
  aporte: "Aporte", rendimiento: "Rendimiento", interes: "Intereses de préstamos", rifa: "Utilidad de rifa",
  gasto: "Gasto del fondo", retiro: "Retiro", ajuste: "Ajuste",
};
