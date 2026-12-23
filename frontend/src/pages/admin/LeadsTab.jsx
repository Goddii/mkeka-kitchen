import { useState } from "react";
import { Inbox, Loader2 } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { formatDate, formatKES } from "../../utils/format";
import LeadDetail from "./LeadDetail";
import { EVENT_TYPE_LABELS, LEAD_STATUS_META, StatusBadge } from "./leadMeta";

export default function LeadsTab() {
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const { data, loading, error, refetch } = useApi("/admin/leads", {
    params: status ? { status } : {},
    initial: { leads: [] },
  });
  const leads = data.leads;
  const selected = leads.find((l) => l.id === selectedId);

  return (
    <div>
      <div
        role="group"
        aria-label="Filter by status"
        className="flex flex-wrap gap-1 rounded-field bg-white/60 p-1"
      >
        {[["", "All"], ...Object.entries(LEAD_STATUS_META).map(([k, m]) => [k, m.label])].map(([key, label]) => (
          <button
            key={key || "all"}
            onClick={() => setStatus(key)}
            aria-pressed={status === key}
            className={`rounded-field px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
              status === key ? "bg-ink text-ivory" : "text-stone hover:text-ink"
            } active:scale-[0.98]`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mt-6 text-sm text-danger">{error}</p>}
      {loading && <Loader2 className="mt-8 h-5 w-5 animate-spin text-stone" aria-label="Loading leads" />}

      {!loading && !leads.length && (
        <div className="card mt-6 flex flex-col items-center p-10 text-center">
          <Inbox className="h-8 w-8 text-stone" />
          <p className="mt-3 font-semibold">No leads here yet</p>
          <p className="mt-1 text-sm text-stone">
            Quote requests from /plan and contact messages appear here.
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <ul className="space-y-2">
          {leads.map((lead) => (
            <li key={lead.id}>
              <button
                onClick={() => setSelectedId(lead.id)}
                aria-current={lead.id === selectedId}
                className={`card flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left transition-colors duration-150 hover:bg-black/[0.03] ${
                  lead.id === selectedId ? "ring-2 ring-ink" : ""
                } active:scale-[0.99]`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {lead.name} <span className="font-normal text-stone">· {lead.reference}</span>
                  </p>
                  <p className="truncate text-xs text-stone">
                    {lead.kind === "event"
                      ? `${EVENT_TYPE_LABELS[lead.event_type]} · ${formatDate(lead.event_date)} · ${lead.guests} guests`
                      : `Message: ${lead.message}`}
                  </p>
                </div>
                {lead.estimate_total && (
                  <span className="text-sm font-semibold tabular-nums">{formatKES(lead.estimate_total)}</span>
                )}
                <StatusBadge status={lead.status} />
              </button>
            </li>
          ))}
        </ul>
        {selected && (
          <div className="lg:sticky lg:top-24">
            <LeadDetail lead={selected} onClose={() => setSelectedId(null)} onSaved={refetch} />
          </div>
        )}
      </div>
    </div>
  );
}
