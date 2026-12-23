import { CalendarDays, Inbox, MessageSquare, Wallet } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { formatKES } from "../../utils/format";

export default function CateringStats({ onOpenTab }) {
  const { data, error } = useApi("/admin/catering-stats");
  if (error) return <p className="text-sm text-danger">{error}</p>;
  if (!data) {
    return (
      <section className="card p-6" aria-hidden="true">
        <div className="h-5 w-40 animate-pulse rounded bg-black/5" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded bg-black/5" />
          ))}
        </div>
      </section>
    );
  }

  const cards = [
    { label: "New quote requests", value: data.leads_by_status.new, icon: Inbox, tab: "leads" },
    { label: "Pipeline value", value: formatKES(data.pipeline_value), icon: Wallet, tab: "leads" },
    { label: "Booked, next 30 days", value: data.upcoming_events, icon: CalendarDays, tab: "events" },
    { label: "Unread messages", value: data.new_messages, icon: MessageSquare, tab: "leads" },
  ];

  return (
    <section className="card p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-stone">Catering pipeline</h2>
        <span className="text-xs text-stone">Tap a row to open</span>
      </div>
      <ul className="mt-4 divide-y divide-black/5">
        {cards.map((card) => (
          <li key={card.label}>
            <button
              onClick={() => onOpenTab(card.tab)}
              className="flex w-full items-center gap-3 py-3 text-left transition-colors duration-150 hover:bg-black/[0.03] active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-field bg-gold/10 text-gold">
                <card.icon className="h-4 w-4" />
              </span>
              <span className="flex-1 text-sm font-medium text-stone">{card.label}</span>
              <span className="text-lg font-semibold tabular-nums">{card.value}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
