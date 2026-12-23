import { useEffect, useState } from "react";
import { Loader2, MessageCircle, Phone, X } from "lucide-react";
import { api, apiError } from "../../api/client";
import { useToast } from "../../components/Toast";
import { formatDate, formatKES, formatPhone } from "../../utils/format";
import { EVENT_TYPE_LABELS, LEAD_STATUS_META } from "./leadMeta";

function Detail({ label, children }) {
  if (!children) return null;
  return (
    <div>
      <dt className="field-label !mb-0.5">{label}</dt>
      <dd className="text-sm text-ink">{children}</dd>
    </div>
  );
}

export default function LeadDetail({ lead, onClose, onSaved }) {
  const { toast } = useToast();
  const [status, setStatus] = useState(lead.status);
  const [notes, setNotes] = useState(lead.admin_notes || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(lead.status);
    setNotes(lead.admin_notes || "");
  }, [lead]);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/admin/leads/${lead.id}`, { status, admin_notes: notes });
      onSaved(data.lead);
      toast(`${lead.reference} updated`);
    } catch (err) {
      toast(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const greeting = encodeURIComponent(`Habari ${lead.name.split(" ")[0]}, this is Mkeka Kitchen about your request ${lead.reference}.`);
  const estimate = lead.estimate;

  return (
    <aside className="card p-6" aria-label={`Lead ${lead.reference}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-stone">{lead.reference}</p>
          <h2 className="text-xl font-bold tracking-tight">{lead.name}</h2>
          {lead.organisation && <p className="text-sm text-stone">{lead.organisation}</p>}
        </div>
        <button onClick={onClose} aria-label="Close lead" className="rounded-field p-1.5 text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink active:scale-[0.95]">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`https://wa.me/${lead.phone}?text=${greeting}`} target="_blank" rel="noreferrer" className="btn-secondary !px-4 !py-2 text-xs active:scale-[0.98]">
          <MessageCircle className="h-4 w-4 text-whatsapp" /> WhatsApp
        </a>
        <a href={`tel:+${lead.phone}`} className="btn-secondary !px-4 !py-2 text-xs active:scale-[0.98]">
          <Phone className="h-4 w-4" /> {formatPhone(lead.phone)}
        </a>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4">
        {lead.kind === "event" ? (
          <>
            <Detail label="Event">{EVENT_TYPE_LABELS[lead.event_type]}</Detail>
            <Detail label="Date">{formatDate(lead.event_date)}</Detail>
            <Detail label="Venue">{lead.venue}</Detail>
            <Detail label="Guests">{lead.guests}</Detail>
            <Detail label="Package">{lead.package?.name} · {lead.service_style}</Detail>
            <Detail label="Email">{lead.email}</Detail>
          </>
        ) : (
          <Detail label="Email">{lead.email}</Detail>
        )}
      </dl>
      {lead.message && (
        <p className="mt-4 rounded-field bg-cream p-3 text-sm leading-relaxed text-stone">“{lead.message}”</p>
      )}

      {estimate && (
        <dl className="mt-5 space-y-1 border-t border-black/5 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-stone">Food</dt><dd>{formatKES(estimate.food_total)}</dd></div>
          {estimate.add_ons.map((a) => (
            <div key={a.key} className="flex justify-between"><dt className="text-stone">{a.label}</dt><dd>{formatKES(a.amount)}</dd></div>
          ))}
          <div className="flex justify-between"><dt className="text-stone">Transport</dt><dd>{formatKES(estimate.transport)}</dd></div>
          <div className="flex justify-between font-bold"><dt>Estimate</dt><dd>{formatKES(estimate.total)}</dd></div>
          <div className="flex justify-between text-stone"><dt>Deposit due</dt><dd>{formatKES(estimate.deposit)}</dd></div>
        </dl>
      )}

      <div className="mt-6 space-y-4 border-t border-black/5 pt-5">
        <label className="block">
          <span className="field-label">Status</span>
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(LEAD_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>{meta.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Internal notes</span>
          <textarea rows={4} maxLength={4000} className="field resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <button onClick={save} disabled={saving} className="btn-primary w-full active:scale-[0.98]">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
        </button>
      </div>
    </aside>
  );
}
