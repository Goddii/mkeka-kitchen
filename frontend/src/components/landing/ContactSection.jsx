import { useState } from "react";
import { Loader2, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { api, apiError } from "../../api/client";
import { BUSINESS } from "../../content/catering";
import DemoNotice from "../DemoNotice";
import { BUSINESS_WHATSAPP } from "../../constants";
import Reveal from "./Reveal";

const EMPTY = { name: "", phone: "", message: "" };

export default function ContactSection() {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState({ status: "idle", message: "" });

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "sending", message: "" });
    try {
      const { data } = await api.post("/contact", form);
      setForm(EMPTY);
      setState({ status: "sent", message: `Asante! Your reference is ${data.reference}. We'll reply shortly.` });
    } catch (err) {
      setState({ status: "error", message: apiError(err) });
    }
  };

  const details = [
    { icon: Phone, label: BUSINESS.phoneDisplay, href: `tel:+${BUSINESS_WHATSAPP}` },
    { icon: MessageCircle, label: "Chat on WhatsApp", href: `https://wa.me/${BUSINESS_WHATSAPP}` },
    { icon: Mail, label: BUSINESS.email, href: `mailto:${BUSINESS.email}` },
    { icon: MapPin, label: BUSINESS.area },
  ];

  return (
    <section id="contact" className="bg-ink text-ivory">
      <div className="mx-auto grid max-w-6xl gap-14 px-5 py-24 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <p className="section-kicker">Karibu</p>
          <h2 className="mt-3 font-serif text-4xl font-medium leading-[1.05] tracking-tight md:text-6xl">
            Tell us about your event.
          </h2>
          <p className="mt-5 max-w-md text-ivory/70">
            The quickest way to a price is the quote builder. It takes about two minutes and gives you an estimate straight away.
          </p>
          <Link to="/plan" className="btn-primary mt-8 !bg-gold !text-ink hover:!bg-gold/90">
            Plan my event
          </Link>
          <ul className="mt-12 space-y-3 text-sm text-ivory/80">
            {details.map(({ icon: Icon, label, href }) => (
              <li key={label} className="flex items-center gap-3">
                <Icon aria-hidden="true" className="h-4 w-4 text-gold" />
                {href ? (
                  <a href={href} className="hover:text-ivory" target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                    {label}
                  </a>
                ) : (
                  label
                )}
              </li>
            ))}
            <li className="pl-7 text-ivory/50">{BUSINESS.hours}</li>
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <form onSubmit={submit} className="rounded-card bg-ivory p-7 text-ink" noValidate>
            <h3 className="text-lg font-semibold">Or send a quick message</h3>
            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="field-label">Your name</span>
                <input required maxLength={100} value={form.name} onChange={set("name")} className="field" autoComplete="name" />
              </label>
              <label className="block">
                <span className="field-label">Phone (M-Pesa number)</span>
                <input required value={form.phone} onChange={set("phone")} className="field" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" />
              </label>
              <label className="block">
                <span className="field-label">Message</span>
                <textarea required maxLength={1000} rows={4} value={form.message} onChange={set("message")} className="field resize-none" />
              </label>
            </div>
            <p className="mt-3 text-[11px] text-mist">We only use your details to reply to you.</p>
            <DemoNotice className="mt-3" />
            <button type="submit" disabled={state.status === "sending"} className="btn-primary mt-5 w-full">
              {state.status === "sending" && <Loader2 className="h-4 w-4 animate-spin" />}
              Send message
            </button>
            {state.message && (
              <p role="status" className={`mt-4 text-sm ${state.status === "error" ? "text-danger" : "text-stone"}`}>
                {state.message}
              </p>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  );
}
