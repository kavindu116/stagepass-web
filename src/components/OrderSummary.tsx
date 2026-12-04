import { formatLKR } from "@/lib/format";

export interface SummaryLine {
  seat: string;
  tier: string;
  price: number;
}

interface Props {
  title: string;
  when: string; // "Mon, 14 Dec 2026 · 7:00 PM"
  where: string;
  tint: string;
  lines: SummaryLine[];
  subtotal: number;
  /** undefined before the order exists — the backend adds the fee when the order is created */
  serviceFee?: number;
  total?: number;
  compact?: boolean;
}

export function OrderSummary({ title, when, where, tint, lines, subtotal, serviceFee, total, compact = false }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {compact ? (
        <>
          <strong className="text-[17px]">Order summary</strong>
          <span className="text-sm text-muted">{title} · {when}</span>
        </>
      ) : (
        <div className="flex items-center gap-3.5">
          <div className="h-20 w-16 flex-none rounded-[10px]" style={{ backgroundColor: tint }} />
          <div className="flex flex-col gap-1">
            <strong>{title}</strong>
            <span className="text-[13px] text-muted">{when}</span>
            <span className="text-[13px] text-muted">{where}</span>
          </div>
        </div>
      )}
      <div className="h-px bg-line" />
      {lines.map((l) => (
        <div key={l.seat} className="flex justify-between text-[15px]">
          <span>{l.tier} · Seat {l.seat}</span>
          <span>{formatLKR(l.price)}</span>
        </div>
      ))}
      <div className="flex justify-between text-[15px] text-muted">
        <span>Service fee</span>
        <span>{serviceFee === undefined ? "Added next step" : formatLKR(serviceFee)}</span>
      </div>
      <div className="h-px bg-line" />
      <div className="flex justify-between text-xl">
        <span>Total</span>
        <strong>{formatLKR(total ?? subtotal)}{total === undefined ? " + fee" : ""}</strong>
      </div>
    </div>
  );
}
