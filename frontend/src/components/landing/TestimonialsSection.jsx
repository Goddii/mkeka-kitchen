import { Star } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export default function TestimonialsSection() {
  const { data: testimonials } = useApi("/testimonials", { pick: "testimonials", initial: [] });
  if (!testimonials.length) return null;
  const hasSamples = testimonials.some((t) => t.is_sample);

  return (
    <section id="reviews" className="mx-auto max-w-6xl px-5 py-24">
      <SectionHeading kicker="Kind words" title="What hosts say after the last plate." />
      <div className="mt-12 grid gap-10 md:grid-cols-3">
        {testimonials.map((t, i) => (
          <Reveal as="figure" key={t.id} delay={i * 0.08} className="flex flex-col">
            <div className="flex gap-0.5 text-gold" aria-label={`${t.rating} out of 5 stars`}>
              {Array.from({ length: t.rating }).map((_, s) => (
                <Star key={s} aria-hidden="true" className="h-4 w-4" fill="currentColor" />
              ))}
            </div>
            <blockquote className="mt-4 flex-1 font-serif text-2xl leading-snug text-ink">“{t.quote}”</blockquote>
            <figcaption className="mt-5 text-sm">
              <span className="font-semibold">{t.name}</span>
              <span className="block text-mist">{t.organisation}</span>
            </figcaption>
          </Reveal>
        ))}
      </div>
      {hasSamples && <p className="mt-10 text-xs text-mist">Sample reviews for demonstration purposes.</p>}
    </section>
  );
}
