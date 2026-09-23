import { TRUST_STATS } from "../../content/catering";
import Reveal from "./Reveal";

export default function TrustBar() {
  return (
    <section aria-label="Mkeka Kitchen in numbers" className="border-y border-ink/10">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 px-5 md:grid-cols-4">
        {TRUST_STATS.map((stat, i) => (
          <Reveal
            key={stat.label}
            delay={i * 0.06}
            className={`py-8 md:py-10 ${i % 2 ? "pl-6" : ""} md:pl-8 ${i ? "md:border-l md:border-ink/10" : "md:pl-0"}`}
          >
            <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist">{stat.label}</dt>
            <dd className="mt-2 font-serif text-4xl font-medium tracking-tight text-ink md:text-5xl">{stat.value}</dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}
