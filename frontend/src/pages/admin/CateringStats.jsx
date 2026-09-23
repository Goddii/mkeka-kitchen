import { CalendarDays, Inbox, MessageSquare, Wallet } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { formatKES } from "../../utils/format";

export default function CateringStats({ onOpenTab }) {
  const { data, error } = useApi("/admin/catering-stats");
  if (error) return <p className="text-sm text-danger">{error}</p>;
  if (!data) return <div className="h-28 animate-pulse rounded-card bg-white/60" aria-hidden="true" />;

  const cards = [
    { label: "New quote requests", value: data.leads_by_status.new, icon: Inbox, tab: "leads" },
    { label: "Pipeline value", value: formatKES(data.pipeline_value), icon: Wallet, tab: "leads" },
    { label: "Booked, next 30 days", value: data.upcoming_events, icon: CalendarDays, tab: "events" },
    { label: "Unread messages", value: data.new_messages, icon: MessageSquare, tab: "leads" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <button key={card.label} onClick={() => onOpenTab(card.tab)} className="card p-5 text-left transition hover:shadow-card-hover">
          <card.icon className="h-5 w-5 text-gold" />
          <p className="mt-3 text-2xl font-bold tracking-tight">{card.value}</p>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-mist">{card.label}</p>
        </button>
      ))}
    </div>
  );
}
