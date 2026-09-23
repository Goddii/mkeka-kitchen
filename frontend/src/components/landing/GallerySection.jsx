import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import SmartImage from "../SmartImage";
import Lightbox from "./Lightbox";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const FILTERS = [
  { key: "", label: "All" },
  { key: "wedding", label: "Weddings" },
  { key: "corporate", label: "Corporate" },
  { key: "party", label: "Parties" },
];

export default function GallerySection() {
  const [filter, setFilter] = useState("");
  const [openIndex, setOpenIndex] = useState(null);
  const { data: items, error } = useApi("/gallery", {
    pick: "items",
    params: filter ? { event_type: filter } : {},
    initial: [],
  });

  return (
    <section id="gallery" className="bg-cream/60">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading kicker="Past events" title="Proof is on the plate." />
          <div role="group" aria-label="Filter gallery" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                className={`rounded-pill px-4 py-2 text-xs font-semibold transition ${
                  filter === f.key ? "bg-ink text-ivory" : "text-stone hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-10 text-sm text-danger">{error}</p>}
        <div className="mt-12 columns-2 gap-4 md:columns-3 lg:columns-4">
          {items.map((item, i) => (
            <Reveal key={item.id} delay={(i % 4) * 0.05} className="mb-4 break-inside-avoid">
              <button
                onClick={() => setOpenIndex(i)}
                className="group block w-full overflow-hidden rounded-card text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
              >
                <SmartImage
                  src={item.image_url}
                  alt={item.caption}
                  className={`w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
                    i % 3 === 1 ? "aspect-[4/5]" : "aspect-[4/3]"
                  }`}
                />
              </button>
              <p className="mt-2 text-xs text-stone">{item.caption}</p>
            </Reveal>
          ))}
        </div>
      </div>
      <Lightbox items={items} index={openIndex} onClose={() => setOpenIndex(null)} onChange={setOpenIndex} />
    </section>
  );
}
