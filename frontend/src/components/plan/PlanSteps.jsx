import { formatKES, isoDaysFromNow } from "../../utils/format";
import DemoNotice from "../DemoNotice";
import { ChoiceCard, Field, FieldError } from "./fields";

const describedBy = (errors, name) => (errors[name] ? `${name}-error` : undefined);

export function StepEvent({ form, set, errors, config }) {
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="field-label">What are you celebrating?</legend>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
          {config.event_types.map((type) => (
            <ChoiceCard
              key={type.key}
              title={type.label}
              selected={form.event_type === type.key}
              onSelect={() => set("event_type", type.key)}
            />
          ))}
        </div>
        <FieldError id="event_type-error" message={errors.event_type} />
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Event date" name="event_date" error={errors.event_date}>
          <input
            id="event_date"
            type="date"
            className="field"
            min={isoDaysFromNow(config.min_days_ahead)}
            max={isoDaysFromNow(config.max_days_ahead)}
            value={form.event_date}
            onChange={(e) => set("event_date", e.target.value)}
            aria-invalid={Boolean(errors.event_date)}
            aria-describedby={describedBy(errors, "event_date")}
          />
        </Field>
        <Field label="Area" name="zone" error={errors.zone}>
          <select
            id="zone"
            className="field"
            value={form.zone}
            onChange={(e) => set("zone", e.target.value)}
            aria-invalid={Boolean(errors.zone)}
            aria-describedby={describedBy(errors, "zone")}
          >
            <option value="">Choose area</option>
            {config.zones.map((zone) => (
              <option key={zone.key} value={zone.key}>{zone.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Venue or estate" name="venue" error={errors.venue} hint="e.g. Karen Country Club, or a home in Runda">
        <input
          id="venue"
          className="field"
          maxLength={200}
          value={form.venue}
          onChange={(e) => set("venue", e.target.value)}
          aria-invalid={Boolean(errors.venue)}
          aria-describedby={describedBy(errors, "venue")}
        />
      </Field>
    </div>
  );
}

export function StepGuests({ form, set, errors, config }) {
  return (
    <div className="space-y-6">
      <Field label="How many guests?" name="guests" error={errors.guests} hint="An estimate is fine. You can change it later.">
        <input
          id="guests"
          type="number"
          inputMode="numeric"
          min={1}
          max={config.max_guests}
          className="field max-w-[200px] text-lg font-semibold"
          value={form.guests}
          onChange={(e) => set("guests", e.target.value)}
          aria-invalid={Boolean(errors.guests)}
          aria-describedby={describedBy(errors, "guests")}
        />
      </Field>
      <fieldset>
        <legend className="field-label">Service style</legend>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
          {config.service_styles.map((style) => (
            <ChoiceCard
              key={style.key}
              title={style.label}
              detail={style.multiplier === 1 ? "Standard package price" : `${style.multiplier > 1 ? "+" : "−"}${Math.round(Math.abs(style.multiplier - 1) * 100)}% on food`}
              selected={form.service_style === style.key}
              onSelect={() => set("service_style", style.key)}
            />
          ))}
        </div>
        <FieldError id="service_style-error" message={errors.service_style} />
      </fieldset>
    </div>
  );
}

export function StepPackage({ form, set, errors, packages }) {
  return (
    <fieldset>
      <legend className="field-label">Choose a package</legend>
      <div role="radiogroup" className="space-y-2">
        {packages.map((pkg) => (
          <ChoiceCard
            key={pkg.id}
            title={`${pkg.name} · ${formatKES(pkg.price_per_head)} per guest`}
            detail={`${pkg.tagline}. From ${pkg.min_guests} guests. ${pkg.menu_items.slice(0, 4).join(", ")}…`}
            selected={form.package_id === pkg.id}
            onSelect={() => set("package_id", pkg.id)}
          />
        ))}
      </div>
      <FieldError id="package_id-error" message={errors.package_id} />
    </fieldset>
  );
}

export function StepExtras({ form, set, config }) {
  const toggle = (key) =>
    set("add_ons", (current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  return (
    <fieldset>
      <legend className="field-label">Anything else? (optional)</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {config.add_ons.map((addOn) => (
          <ChoiceCard
            key={addOn.key}
            role="checkbox"
            title={addOn.label}
            detail={addOn.unit === "per_guest" ? `${formatKES(addOn.price)} per guest` : `${formatKES(addOn.price)} flat`}
            selected={form.add_ons.includes(addOn.key)}
            onSelect={() => toggle(addOn.key)}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function StepDetails({ form, set, errors }) {
  const input = (name, props = {}) => (
    <input
      id={name}
      className="field"
      value={form[name]}
      onChange={(e) => set(name, e.target.value)}
      aria-invalid={Boolean(errors[name])}
      aria-describedby={describedBy(errors, name)}
      {...props}
    />
  );
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Your name" name="name" error={errors.name}>{input("name", { autoComplete: "name", maxLength: 100 })}</Field>
      <Field label="Phone (M-Pesa)" name="phone" error={errors.phone}>
        {input("phone", { inputMode: "tel", autoComplete: "tel", placeholder: "0712 345 678" })}
      </Field>
      <Field label="Email (optional)" name="email" error={errors.email}>{input("email", { type: "email", autoComplete: "email", maxLength: 120 })}</Field>
      <Field label="Organisation (optional)" name="organisation" error={errors.organisation}>
        {input("organisation", { autoComplete: "organization", maxLength: 120 })}
      </Field>
      <div className="sm:col-span-2">
        <Field label="Notes (optional)" name="message" hint="Dietary needs, timings, dishes you'd like to swap…">
          <textarea
            id="message"
            rows={4}
            maxLength={1000}
            className="field resize-none"
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
          />
        </Field>
      </div>
      <p className="text-[11px] text-mist sm:col-span-2">
        We use your details only to prepare and discuss this quote (Kenya Data Protection Act, 2019).
      </p>
      <DemoNotice className="sm:col-span-2" />
    </div>
  );
}
