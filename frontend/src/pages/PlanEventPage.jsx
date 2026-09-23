import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api, apiError } from "../api/client";
import { useApi } from "../hooks/useApi";
import TopBar from "../components/TopBar";
import EstimatePanel from "../components/plan/EstimatePanel";
import PlanSuccess from "../components/plan/PlanSuccess";
import { StepDetails, StepEvent, StepExtras, StepGuests, StepPackage } from "../components/plan/PlanSteps";
import { EMPTY_PLAN, PLAN_STEPS, validateStep } from "../components/plan/planValidation";
import { useAvailability, useEstimate } from "../components/plan/useEstimate";

const STEP_COMPONENTS = {
  event: StepEvent,
  guests: StepGuests,
  package: StepPackage,
  extras: StepExtras,
  details: StepDetails,
};

function initialPlan(params, packages) {
  const pkg = packages.find((p) => p.slug === params.get("package"));
  return {
    ...EMPTY_PLAN,
    event_type: params.get("event") || "",
    package_id: pkg?.id ?? null,
  };
}

export default function PlanEventPage() {
  const [params] = useSearchParams();
  const config = useApi("/catering/config");
  const packagesApi = useApi("/packages", { pick: "packages", initial: [] });
  const packages = packagesApi.data;

  const [form, setForm] = useState(EMPTY_PLAN);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);
  const headingRef = useRef(null);

  // Pre-fill from ?event= and ?package= once packages are known.
  useEffect(() => {
    if (packages.length) setForm((f) => ({ ...initialPlan(params, packages), ...stripEmpty(f) }));
  }, [packages, params]);

  const available = useAvailability(form.event_date);
  const { estimate, error: estimateError, loading: estimating } = useEstimate(form, packages);
  const selectedPackage = useMemo(() => packages.find((p) => p.id === form.package_id), [packages, form.package_id]);

  // `value` may be a function of the previous field value (safe for rapid toggles).
  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: typeof value === "function" ? value(f[key]) : value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const stepKey = PLAN_STEPS[step].key;
  const context = { config: config.data, packages, available };

  const goTo = (index) => {
    setStep(index);
    setErrors({});
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const next = () => {
    const found = validateStep(stepKey, form, context);
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    goTo(step + 1);
  };

  const submit = async () => {
    const found = validateStep("details", form, context);
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const { data } = await api.post("/leads", { ...form, guests: Number(form.guests) });
      setResult({ lead: data.lead, whatsappUrl: data.whatsapp_url });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const loadError = config.error || packagesApi.error;
  const ready = config.data && packages.length;
  const StepComponent = STEP_COMPONENTS[stepKey];
  const isLast = step === PLAN_STEPS.length - 1;

  return (
    <div className="min-h-[100dvh] bg-cream/50 pb-24">
      <TopBar />
      <div className="mx-auto max-w-6xl px-5 pt-24">
        {result ? (
          <PlanSuccess lead={result.lead} whatsappUrl={result.whatsappUrl} />
        ) : (
          <>
            <Link to="/" className="text-xs font-semibold text-mist hover:text-ink">← Back to home</Link>
            <p className="section-kicker mt-6">Plan my event</p>
            <h1 className="section-title mt-2 max-w-2xl">Get a catering estimate in two minutes.</h1>

            {loadError && <p className="mt-8 text-sm text-danger">{loadError}</p>}
            {!ready && !loadError && (
              <div className="mt-10 flex items-center gap-2 text-sm text-mist">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading packages…
              </div>
            )}

            {ready && (
              <div className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
                <section className="rounded-card bg-white p-6 shadow-card sm:p-8">
                  <ol className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Progress">
                    {PLAN_STEPS.map((s, i) => (
                      <li key={s.key}>
                        <button
                          type="button"
                          disabled={i > step}
                          onClick={() => goTo(i)}
                          aria-current={i === step ? "step" : undefined}
                          className={`text-[11px] font-semibold uppercase tracking-[0.14em] transition ${
                            i === step ? "text-ink" : i < step ? "text-gold hover:text-ink" : "text-mist"
                          }`}
                        >
                          {i + 1}. {s.label}
                        </button>
                      </li>
                    ))}
                  </ol>

                  <h2 ref={headingRef} tabIndex={-1} className="mt-6 text-2xl font-semibold tracking-tight outline-none">
                    {PLAN_STEPS[step].label}
                  </h2>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={stepKey}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.25 }}
                      className="mt-6"
                    >
                      <StepComponent form={form} set={set} errors={errors} config={config.data} packages={packages} />
                    </motion.div>
                  </AnimatePresence>

                  {submitError && <p role="alert" className="mt-6 text-sm font-medium text-danger">{submitError}</p>}

                  <div className="mt-8 flex items-center justify-between border-t border-ink/10 pt-6">
                    <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} className="btn-secondary disabled:invisible">
                      <ArrowLeft className="h-4 w-4" /> Back
                    </button>
                    {isLast ? (
                      <button type="button" onClick={submit} disabled={submitting} className="btn-primary">
                        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                        Request my quote
                      </button>
                    ) : (
                      <button type="button" onClick={next} className="btn-primary">
                        Continue <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </section>

                <div className="lg:sticky lg:top-24">
                  <EstimatePanel estimate={estimate} loading={estimating} error={estimateError} pkg={selectedPackage} />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Keep only the fields the user has already filled, so pre-fill never overwrites input. */
function stripEmpty(form) {
  return Object.fromEntries(
    Object.entries(form).filter(([key, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      if (key === "service_style") return false;
      return value !== "" && value !== null;
    })
  );
}
