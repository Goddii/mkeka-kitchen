import { HOW_IT_WORKS } from "../../content/catering";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-cream/60">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading kicker="How it works" title="From first message to full plates in three steps." />
        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {HOW_IT_WORKS.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 0.08} className="border-t border-ink/15 pt-6">
              <span className="font-serif text-5xl font-light text-gold">0{i + 1}</span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
