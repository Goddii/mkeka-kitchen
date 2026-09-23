import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import { formatKES } from "../../utils/format";
import SmartImage from "../SmartImage";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

function PackageCard({ pkg, index }) {
  const featured = pkg.is_featured;
  const tone = featured ? "bg-ink text-ivory" : "bg-ivory text-ink shadow-card";
  const muted = featured ? "text-ivory/70" : "text-stone";
  const divider = featured ? "border-ivory/15" : "border-ink/10";

  return (
    <Reveal delay={index * 0.08} className={`flex flex-col rounded-card p-3 pb-7 ${tone}`}>
      <SmartImage
        src={pkg.image_url}
        alt={`${pkg.name} package spread`}
        className="aspect-[16/10] w-full rounded-field object-cover"
      />
      <div className="flex flex-1 flex-col px-4 pt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-3xl font-medium">{pkg.name}</h3>
          {featured && (
            <span className="rounded-pill bg-gold px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
              Most booked
            </span>
          )}
        </div>
        <p className={`mt-1 text-sm ${muted}`}>{pkg.tagline}</p>

        <p className="mt-6">
          <span className="text-4xl font-bold tracking-tight">{formatKES(pkg.price_per_head)}</span>
          <span className={`ml-1 text-sm ${muted}`}>per guest</span>
        </p>
        <p className={`mt-1 text-xs ${muted}`}>From {pkg.min_guests} guests · buffet service</p>

        <ul className="mt-6 space-y-2 text-sm">
          {pkg.menu_items.map((item) => (
            <li key={item} className="flex gap-2.5">
              <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              {item}
            </li>
          ))}
        </ul>
        <p className={`mb-7 mt-5 border-t pt-4 text-xs leading-relaxed ${muted} ${divider}`}>
          Includes {pkg.inclusions.join(", ").toLowerCase()}.
        </p>

        <Link
          to={`/plan?package=${pkg.slug}`}
          className={`mt-auto ${featured ? "btn-primary !bg-ivory !text-ink hover:!bg-ivory/90" : "btn-secondary"}`}
        >
          Get a quote with {pkg.name}
        </Link>
      </div>
    </Reveal>
  );
}

export default function PackagesSection() {
  const { data: packages, loading, error } = useApi("/packages", { pick: "packages", initial: [] });

  return (
    <section id="packages" className="mx-auto max-w-6xl px-5 py-24">
      <SectionHeading kicker="Packages" title="Clear prices, per guest." >
        Every package can be adjusted. Swap dishes, add serving staff, tents or drinks in the quote builder.
      </SectionHeading>

      {error && <p className="mt-10 text-sm text-danger">{error}</p>}
      {loading && <div className="mt-12 h-96 animate-pulse rounded-card bg-cream" aria-hidden="true" />}
      {!loading && !error && (
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {packages.map((pkg, i) => (
            <PackageCard key={pkg.id} pkg={pkg} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
