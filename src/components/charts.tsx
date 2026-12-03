import { money } from "@/lib/format";

/** Gráfica de área simple, a escala, con el último punto resaltado. */
export function AreaChart({ points, labels, height = 120 }: { points: number[]; labels: string[]; height?: number }) {
  const w = 320, pad = 8, base = height - 18;
  const max = Math.max(...points, 1);
  const step = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0;
  const xy = points.map((v, i) => [pad + i * step, base - (v / max) * (base - 12)] as const);
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = xy.at(-1)!;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-auto" role="img" aria-label={`Último valor ${money(points.at(-1))}`}>
      <line x1={pad} x2={w - pad} y1={base} y2={base} stroke="var(--line)" />
      <polygon points={`${pad},${base} ${line} ${last[0]},${base}`} fill="var(--brand-soft)" />
      <polyline points={line} fill="none" stroke="var(--brand)" strokeWidth={2} />
      <circle cx={last[0]} cy={last[1]} r={4} fill="var(--brand)" />
      {labels.map((l, i) => (i === 0 || i === labels.length - 1 || i === Math.floor(labels.length / 2)) && (
        <text key={i} x={pad + i * step} y={height - 4} fontSize={10} fill="var(--muted)"
          textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"}>{l}</text>
      ))}
    </svg>
  );
}

const COLORS = ["var(--brand)", "var(--gold)", "#7C8FC9", "var(--muted)"];

export function Donut({ parts }: { parts: { label: string; value: number }[] }) {
  const total = parts.reduce((s, p) => s + Math.max(p.value, 0), 0);
  const r = 34, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <svg viewBox="0 0 90 90" width={100} height={100} aria-hidden="true">
        <circle cx={45} cy={45} r={r} fill="none" stroke="var(--soft)" strokeWidth={14} />
        {total > 0 && parts.map((p, i) => {
          const v = Math.max(p.value, 0) / total;
          const el = (
            <circle key={p.label} cx={45} cy={45} r={r} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth={14}
              strokeDasharray={`${c * v} ${c}`} strokeDashoffset={-c * acc} transform="rotate(-90 45 45)" />
          );
          acc += v;
          return el;
        })}
      </svg>
      <ul className="text-sm flex flex-col gap-1">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="text-muted">{p.label}</span>
            <span className="num money">{money(p.value)}</span>
            {total > 0 && <span className="text-xs text-muted">{Math.round((Math.max(p.value, 0) / total) * 100)}%</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
