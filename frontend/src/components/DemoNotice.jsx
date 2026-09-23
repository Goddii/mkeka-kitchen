import { IS_DEMO } from "../constants";

/** Warns visitors on the public demo that submissions are visible to others. */
export default function DemoNotice({ className = "" }) {
  if (!IS_DEMO) return null;
  return (
    <p role="note" className={`rounded-field bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-[#6b5608] ${className}`}>
      Demo site: please use sample details, not your real name or number. Anyone with the demo admin login can see
      submissions, and they are deleted within 24 hours.
    </p>
  );
}
