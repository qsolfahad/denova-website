import { Minus, Plus } from "lucide-react";

export function QuantityStepper({ value, max, label, onChange }: { value: number; max: number; label: string; onChange: (value: number) => void }) {
  const button = "grid size-11 place-items-center disabled:opacity-35";
  return (
    <div role="group" aria-label={`Quantity of ${label}`} className="inline-flex items-center border border-current/40">
      <button type="button" className={button} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="One less"><Minus size={16} /></button>
      <span className="min-w-7 text-center" aria-live="polite">{value}</span>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="One more"><Plus size={16} /></button>
    </div>
  );
}
