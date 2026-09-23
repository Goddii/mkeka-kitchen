import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SERVICES } from "../../content/catering";
import SmartImage from "../SmartImage";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export default function ServicesSection() {
  return (
    <section id="services" className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <SectionHeading kicker="What we cater" title="Every gathering has its own table.">
          Tell us the occasion and we will shape the menu, service and staffing around it.
        </SectionHeading>
        <Reveal delay={0.1} className="mt-8">
          <Link to="/plan" className="btn-primary">Plan my event</Link>
        </Reveal>
      </div>

      <ol className="divide-y divide-ink/10 border-y border-ink/10">
        {SERVICES.map((service, i) => (
          <Reveal as="li" key={service.key} delay={i * 0.04}>
            <Link
              to={`/plan?event=${service.key}`}
              className="group grid grid-cols-[88px_1fr_auto] items-center gap-5 py-6 transition sm:grid-cols-[120px_1fr_auto]"
            >
              <SmartImage
                src={service.image}
                alt={service.title}
                className="aspect-[4/3] w-full rounded-field object-cover"
              />
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">{service.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone">{service.blurb}</p>
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-mist">{service.guests}</p>
              </div>
              <ArrowUpRight
                aria-hidden="true"
                className="h-5 w-5 text-mist transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </Link>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
