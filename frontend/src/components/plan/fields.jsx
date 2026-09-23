import { Check } from "lucide-react";

export function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-danger">
      {message}
    </p>
  );
}

export function Field({ label, error, name, hint, children }) {
  return (
    <div>
      <label htmlFor={name} className="field-label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-mist">{hint}</p>}
      <FieldError id={`${name}-error`} message={error} />
    </div>
  );
}

/** Selectable card used as a radio or checkbox. */
export function ChoiceCard({ selected, onSelect, title, detail, role = "radio" }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-field border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${
        selected ? "border-ink bg-ink/[0.03]" : "border-ink/10 bg-white hover:border-ink/30"
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${
          role === "radio" ? "rounded-full" : "rounded-md"
        } ${selected ? "border-ink bg-ink text-ivory" : "border-ink/25"}`}
      >
        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <span>
        <span className="block text-sm font-semibold text-ink">{title}</span>
        {detail && <span className="mt-0.5 block text-xs leading-relaxed text-stone">{detail}</span>}
      </span>
    </button>
  );
}
