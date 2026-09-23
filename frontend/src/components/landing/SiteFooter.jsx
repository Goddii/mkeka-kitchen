import { Link } from "react-router-dom";
import { BUSINESS } from "../../content/catering";

const LINKS = [
  { label: "Plan an event", to: "/plan" },
  { label: "Menu & platters", to: "/menu" },
  { label: "Packages", to: "/#packages" },
  { label: "Gallery", to: "/#gallery" },
  { label: "FAQ", to: "/#faq" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-ivory/10 bg-ink pb-32 text-ivory/60 lg:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 pt-10 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-serif text-2xl text-ivory">{BUSINESS.name}</p>
          <p className="mt-1 text-sm">Kenyan catering for every gathering.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {LINKS.map((link) => (
            <Link key={link.label} to={link.to} className="hover:text-ivory">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mx-auto mt-10 max-w-6xl px-5 text-xs text-ivory/40">
        Demo site: the business, reviews, figures and images are sample content. © {new Date().getFullYear()} {BUSINESS.name}.
      </p>
    </footer>
  );
}
