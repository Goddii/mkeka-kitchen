// Display metadata for lead statuses in the admin pipeline.
export const LEAD_STATUS_META = {
  new: { label: "New", tone: "bg-gold/15 text-[#7a6309]" },
  contacted: { label: "Contacted", tone: "bg-sky-100 text-sky-800" },
  quoted: { label: "Quoted", tone: "bg-violet-100 text-violet-800" },
  deposit_paid: { label: "Deposit paid", tone: "bg-emerald-100 text-emerald-800" },
  confirmed: { label: "Confirmed", tone: "bg-emerald-600 text-white" },
  completed: { label: "Completed", tone: "bg-ink/10 text-stone" },
  lost: { label: "Lost", tone: "bg-rose-100 text-rose-800" },
};

export const EVENT_TYPE_LABELS = {
  wedding: "Wedding & Ruracio",
  corporate: "Corporate",
  party: "Party & Graduation",
  memorial: "Memorial & Church",
  meal_plan: "Office meal plan",
};

export function StatusBadge({ status }) {
  const meta = LEAD_STATUS_META[status] || { label: status, tone: "bg-ink/10 text-stone" };
  return (
    <span className={`inline-flex rounded-pill px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
      {meta.label}
    </span>
  );
}
