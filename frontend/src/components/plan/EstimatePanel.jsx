import { Loader2 } from "lucide-react";
import { formatKES } from "../../utils/format";

function Row({ label, value, strong }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "text-base font-bold text-ink" : "text-sm text-stone"}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

export default function EstimatePanel({ estimate, loading, error, pkg }) {
  return (
    <aside aria-live="polite" className="rounded-card bg-ivory p-6 shadow-card">
      <div className="flex items-center justify-between">
        <p className="section-kicker">Your estimate</p>
        {loading && <Loader2 aria-label="Updating estimate" className="h-4 w-4 animate-spin text-mist" />}
      </div>

      {!estimate && !error && (
        <p className="mt-4 text-sm leading-relaxed text-stone">
          Choose your area, guest count and a package to see a live price.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}

      {estimate && (
        <>
          <p className="mt-4 text-4xl font-bold tracking-tight tabular-nums">{formatKES(estimate.total)}</p>
          <p className="text-sm text-stone">
            about {formatKES(estimate.per_head)} per guest · {estimate.guests} guests
          </p>
          <dl className="mt-6 space-y-2 border-t border-ink/10 pt-4">
            <Row label={`${pkg?.name ?? "Food"} (${formatKES(estimate.food_per_head)} × ${estimate.guests})`} value={formatKES(estimate.food_total)} />
            {estimate.add_ons.map((line) => (
              <Row key={line.key} label={line.label} value={formatKES(line.amount)} />
            ))}
            <Row label="Transport & setup" value={formatKES(estimate.transport)} />
            <div className="border-t border-ink/10 pt-2">
              <Row label="Estimated total" value={formatKES(estimate.total)} strong />
              <Row label={`Deposit to reserve (${estimate.deposit_percent}%)`} value={formatKES(estimate.deposit)} />
            </div>
          </dl>
          <p className="mt-4 text-[11px] leading-relaxed text-mist">
            This is an estimate. We confirm the final quote with you before any payment.
          </p>
        </>
      )}
    </aside>
  );
}
