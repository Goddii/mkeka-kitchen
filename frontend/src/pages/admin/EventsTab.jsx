import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { formatDate, formatPhone } from "../../utils/format";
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

function pillClass(event) {
  return BOOKED.has(event.status) ? "bg-emerald-600 text-white" : "bg-gold/20 text-[#7a6309]";
}

function isToday(year, monthIndex, day) {
  const now = new Date();
  return now.getFullYear() === year && now.getMonth() === monthIndex && now.getDate() === day;
}

export default function EventsTab() {
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(null);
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

  const shift = (delta) => {
    setSelectedDay(null);
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
  };
  const goToday = () => {
    setSelectedDay(null);
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
  };
  const title = cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const selectedEvents = selectedDay ? byDay[selectedDay] || [] : [];
  const selectedDate = selectedDay ? `${month}-${String(selectedDay).padStart(2, "0")}` : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          <p className="mt-1 text-sm text-stone">
            {data.events.length === 0
              ? "No events this month"
              : `${data.events.length} ${data.events.length === 1 ? "event" : "events"} across ${Object.keys(byDay).length} ${Object.keys(byDay).length === 1 ? "date" : "dates"}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={goToday}
            className="rounded-field px-3 py-1.5 text-xs font-semibold text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink active:scale-[0.98]"
          >
            Today
          </button>
          <button
            onClick={() => shift(-1)}
            aria-label="Previous month"
            className="rounded-field p-2 text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink active:scale-[0.95]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => shift(1)}
            aria-label="Next month"
            className="rounded-field p-2 text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink active:scale-[0.95]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-7 border-b border-black/5 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-stone">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2.5">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {monthCells(cursor.getFullYear(), cursor.getMonth()).map((day, i) => {
            const events = day ? byDay[day] || [] : [];
            const isSelected = events.length > 0 && selectedDay === day;
            const today = day ? isToday(cursor.getFullYear(), cursor.getMonth(), day) : false;
            return (
              <div
                key={i}
                className={`min-h-[88px] border-b border-r border-black/5 p-1.5 sm:min-h-[118px] ${
                  events.length ? "bg-gold/[0.07]" : ""
                } ${isSelected ? "ring-2 ring-inset ring-ink/60" : ""}`}
              >
                {day && (
                  <>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                          today
                            ? "bg-gold text-ink"
                            : events.length
                            ? "bg-ink text-ivory"
                            : "text-stone"
                        }`}
                        aria-label={today ? "Today" : undefined}
                      >
                        {day}
                      </span>
                      {events.length > 0 && (
                        <span className="hidden text-[9px] font-bold uppercase tracking-wide text-gold sm:inline">
                          {events.length}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 space-y-1">
                      {events.map((event) => (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          title={`${event.name} · ${EVENT_TYPE_LABELS[event.event_type] || event.event_type} · ${event.guests} guests`}
                          className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold transition-colors duration-150 ${pillClass(event)} ${
                            isSelected ? "ring-2 ring-ink/40" : ""
                          } active:scale-[0.98]`}
                        >
                          <span className="hidden sm:inline">{event.name.split(" ")[0]} · </span>
                          {event.guests}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-stone">
        Gold tint and dark date badge = a date with an event. Green = booked (deposit paid or confirmed). Gold = still in the pipeline. Click a date to see who booked.
      </p>

      {selectedDay && selectedEvents.length > 0 && (
        <section className="card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-stone">
            <CalendarDays className="h-4 w-4 text-gold" /> {formatDate(selectedDate)}
          </h3>
          <ul className="mt-4 space-y-3">
            {selectedEvents.map((event) => (
              <li key={event.id} className="rounded-field border border-black/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{event.name}</p>
                  <StatusBadge status={event.status} />
                </div>
                <p className="mt-1 text-sm text-stone">
                  {EVENT_TYPE_LABELS[event.event_type] || event.event_type} · {event.guests} guests
                  {event.venue ? ` · ${event.venue}` : ""}
                </p>
                <p className="mt-1 text-xs text-stone">
                  Phone: {formatPhone(event.phone)}
                  {event.organisation ? ` · ${event.organisation}` : ""}
                  {event.package ? ` · ${event.package.name}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-3 text-sm font-semibold text-stone">All events in {title}</h3>
        {data.events.length === 0 ? (
          <p className="card p-6 text-center text-sm text-stone">No events booked for this month.</p>
        ) : (
          <ul className="space-y-2">
            {data.events.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  onClick={() => setSelectedDay(Number(event.event_date.slice(8, 10)))}
                  className="card flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left transition-colors duration-150 hover:bg-black/[0.03] active:scale-[0.99]"
                >
                  <span className="w-32 text-sm font-semibold tabular-nums">{formatDate(event.event_date)}</span>
                  <span className="flex-1 text-sm">
                    <span className="font-semibold">{event.name}</span>
                    {" · "}
                    {EVENT_TYPE_LABELS[event.event_type] || event.event_type}
                    {" · "}
                    {event.guests} guests
                    {event.venue ? ` · ${event.venue}` : ""}
                    <span className="mt-0.5 block text-xs text-stone">{formatPhone(event.phone)}</span>
                  </span>
                  <StatusBadge status={event.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
