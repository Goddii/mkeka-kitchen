/**
 * Foreground island — CSS-drawn counter edge that overlaps the info card
 * and dish selector to create depth. Desktop only.
 *
 * Matches the white island counter visible in the reference frames
 * (kitchen-reference.jpg). The shape should read as "counter edge in
 * front of the card," not as a literal illustrated stool.
 */
export default function ForegroundIsland() {
  return (
    <div
      className="pointer-events-none absolute bottom-0 right-0 z-30 hidden lg:block"
      aria-hidden="true"
    >
      {/* Counter top surface — off-white rectangle */}
      <div
        className="absolute bottom-[100px] right-[-40px] h-[60px] w-[420px] rounded-tl-card"
        style={{
          background: "#f0ebe1",
          boxShadow: "0 -8px 24px rgba(60, 55, 45, 0.08)",
        }}
      />
      {/* Counter front face — slightly darker to show depth */}
      <div
        className="absolute bottom-[40px] right-[-40px] h-[60px] w-[420px]"
        style={{
          background: "#e6dfd4",
        }}
      />
      {/* Stool 1 — dark oval */}
      <div
        className="absolute bottom-[50px] right-[140px] h-[18px] w-[18px] rounded-full"
        style={{
          background: "#3f3a36",
          boxShadow: "0 4px 12px rgba(60, 55, 45, 0.2)",
        }}
      />
      {/* Stool 2 — dark oval */}
      <div
        className="absolute bottom-[50px] right-[220px] h-[18px] w-[18px] rounded-full"
        style={{
          background: "#3f3a36",
          boxShadow: "0 4px 12px rgba(60, 55, 45, 0.2)",
        }}
      />
    </div>
  );
}
