import { useState } from "react";

/**
 * <img> that degrades to a woven-mat placeholder when the file is missing.
 * Generated artwork lands in /public/generated/ later, so every image on the
 * catering pages must look intentional before it exists.
 */
export default function SmartImage({ src, alt, className = "", label, ...rest }) {
  const [failed, setFailed] = useState(!src);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`mkeka-placeholder flex items-end p-4 ${className}`}
      >
        {label && (
          <span className="rounded-pill bg-ivory/90 px-3 py-1 text-[11px] font-semibold text-stone">
            {label}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
}
