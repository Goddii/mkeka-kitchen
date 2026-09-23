import { Plus } from "lucide-react";
import { FAQ } from "../../content/catering";
import SectionHeading from "./SectionHeading";

export default function FaqSection() {
  return (
    <section id="faq" className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
      <SectionHeading kicker="Questions" title="Good to know before you book." />
      <div className="divide-y divide-ink/10 border-y border-ink/10">
        {FAQ.map((item) => (
          <details key={item.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-base font-semibold text-ink marker:content-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
              {item.q}
              <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-mist transition group-open:rotate-45" />
            </summary>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-stone">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
