/**
 * Fixed kitchen backdrop for the hero stage — the image is part of the composition.
 * Sizing and crop live in `.kitchen-stage` (index.css) so mobile and desktop can differ.
 */
export default function BackgroundLayers() {
  return <div className="kitchen-stage fixed inset-0 -z-30" aria-hidden="true" />;
}
