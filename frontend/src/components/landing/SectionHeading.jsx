import Reveal from "./Reveal";

export default function SectionHeading({ kicker, title, children, align = "left" }) {
  const alignment = align === "center" ? "mx-auto text-center" : "";
  return (
    <Reveal className={`max-w-2xl ${alignment}`}>
      <p className="section-kicker">{kicker}</p>
      <h2 className="section-title mt-3">{title}</h2>
      {children && <p className="mt-4 text-base leading-relaxed text-stone">{children}</p>}
    </Reveal>
  );
}
