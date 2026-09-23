import { CheckCircle2, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate, formatKES } from "../../utils/format";

export default function PlanSuccess({ lead, whatsappUrl }) {
  return (
    <div className="mx-auto max-w-xl text-center">
      <CheckCircle2 aria-hidden="true" className="mx-auto h-14 w-14 text-gold" strokeWidth={1.5} />
      <h1 className="mt-5 font-serif text-4xl font-medium tracking-tight md:text-5xl">Asante, {lead.name.split(" ")[0]}!</h1>
      <p className="mt-3 text-stone">
        Your quote request <strong className="text-ink">{lead.reference}</strong> is in. We'll call or WhatsApp you
        within two hours (Mon–Sat, 8am–7pm).
      </p>

      <dl className="mx-auto mt-8 grid max-w-sm grid-cols-2 gap-4 rounded-card bg-ivory p-6 text-left shadow-card">
        <div><dt className="field-label">Date</dt><dd className="text-sm font-semibold">{formatDate(lead.event_date)}</dd></div>
        <div><dt className="field-label">Guests</dt><dd className="text-sm font-semibold">{lead.guests}</dd></div>
        <div><dt className="field-label">Package</dt><dd className="text-sm font-semibold">{lead.package?.name}</dd></div>
        <div><dt className="field-label">Estimate</dt><dd className="text-sm font-semibold">{formatKES(lead.estimate_total)}</dd></div>
      </dl>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn-primary !bg-whatsapp !text-white hover:!bg-whatsapp/90">
          <MessageCircle className="h-4 w-4" /> Send on WhatsApp
        </a>
        <Link to="/" className="btn-secondary">Back to home</Link>
      </div>
      <p className="mt-4 text-xs text-mist">Sending on WhatsApp is optional, but it helps us reply faster.</p>
    </div>
  );
}
