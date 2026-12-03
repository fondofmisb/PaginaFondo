const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const money = (n: number | string | null | undefined) => cop.format(Number(n ?? 0));
export const signedMoney = (n: number | string) => (Number(n) > 0 ? "+" : "") + cop.format(Number(n));

/** "2027-01-01" -> "enero 2027" */
export function monthLabel(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return `${MESES[m - 1]} ${y}`;
}

/** "2027-01-15" -> "15 ene 2027" (sin desfase de zona horaria) */
export function dateLabel(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)} ${y}`;
}

export function dateTimeLabel(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" });
}

/** Fecha de hoy en Bogotá, formato YYYY-MM-DD. */
export function todayBogota() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
}

export const firstOfMonth = (iso: string) => iso.slice(0, 7) + "-01";
export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Cuota fija (sistema francés), igual que loan_schedule en la base de datos. */
export function loanPayment(amount: number, installments: number, monthlyRatePct: number) {
  const r = monthlyRatePct / 100;
  if (r === 0) return Math.round(amount / installments);
  return Math.round((amount * r) / (1 - Math.pow(1 + r, -installments)));
}
