import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { formatDate } from "../../utils/format";
import { EVENT_TYPE_LABELS, StatusBadge } from "./leadMeta";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const BOOKED = new Set(["deposit_paid", "confirmed", "completed"]);

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Cells for a Monday-first month grid: nulls for leading blanks, then day numbers. */
function monthCells(year, monthIndex) {
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const days = new Date(year, monthIndex + 1, 0).getDate();
  return [...Array(firstWeekday).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

export default function EventsTab() {
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const month = monthKey(cursor);
  const { data, error } = useApi("/admin/events", { params: { month }, initial: { events: [] } });

  const byDay = useMemo(() => {
    const map = {};
    for (const event of data.events) {
      const day = Number(event.event_date.slice(8, 10));
      map[day] = [...(map[day] || []), event];
    }
    return map;
  }, [data.events]);

  const shift = (delta) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  const title = cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="mt-8 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <div className="flex gap-1">
          <button onClick={() => shift(-1)} aria-label="Previous month" className="rounded-field p-2 hover:bg-black/5"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => shift(1)} aria-label="Next month" className="rounded-field p-2 hover:bg-black/5"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-7 border-b border-black/5 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-mist">
          {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {monthCells(cursor.getFullYear(), cursor.getMonth()).map((day, i) => (
            <div key={i} className="min-h-[72px] border-b border-r border-black/5 p-1.5 sm:min-h-[96px]">
              {day && (
                <>
                  <span className="text-xs font-semibold text-stone">{day}</span>
                  <div className="mt-1 space-y-1">
                    {(byDay[day] || []).map((event) => (
                      <p
                        key={event.id}
                        title={`${event.name} · ${event.guests} guests`}
                        className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          BOOKED.has(event.status) ? "bg-emerald-600 text-white" : "bg-gold/20 text-[#7a6309]"
                        }`}
                      >
                        <span className="hidden sm:inline">{event.name.split(" ")[0]} · </span>{event.guests}
                      </p>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="text-xs text-mist">Green = booked (deposit paid or confirmed). Gold = still in the pipeline.</p>

      <ul className="space-y-2">
        {data.events.map((event) => (
          <li key={event.id} className="card flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
            <span className="w-32 text-sm font-semibold">{formatDate(event.event_date)}</span>
            <span className="flex-1 text-sm">
              {event.name} · {EVENT_TYPE_LABELS[event.event_type]} · {event.guests} guests · {event.venue}
            </span>
            <StatusBadge status={event.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
