/**
 * Fixed background — quiet stage.
 * Single layer, no overlays, no decorative elements.
 * The kitchen image should be felt, not seen.
 */
export default function BackgroundLayers() {
  return (
    <div
      className="fixed inset-0 -z-30"
      style={{
        backgroundColor: "var(--wall-tone)",
        backgroundImage: "var(--kitchen-bg)",
        backgroundSize: "120% auto",
        backgroundPosition: "40% center",
        backgroundRepeat: "no-repeat",
        filter: "saturate(0.95)",
        opacity: 0.9,
      }}
      aria-hidden="true"
    />
  );
}
