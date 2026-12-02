"use client";

import { useState } from "react";
import Image from "next/image";
import { Package } from "lucide-react";
import { SAMPLE_IMAGE_LABEL } from "../lib/sample-image";

/**
 * Product image with honest fallbacks, tried in order:
 *   1. the listing's real image;
 *   2. a representative sample photo (see lib/sample-image.ts), always
 *      labelled "Sample image" unless the caller hides the label on a tiny
 *      thumbnail — used when there is no image, or the file fails to load
 *      (several legacy rows point at files that do not exist);
 *   3. a neutral "No image provided" placeholder.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  sample = null,
  sampleBadgeClassName = "bottom-2 left-2",
  priority = false,
  fit = "cover",
  className = "",
  placeholderLabel = "No image provided",
}: {
  src: string | null;
  alt: string;
  sizes: string;
  /** Stand-in photo shown when `src` is missing or broken. */
  sample?: string | null;
  /** Where the "Sample image" label sits; `null` hides it (tiny thumbnails only). */
  sampleBadgeClassName?: string | null;
  priority?: boolean;
  fit?: "cover" | "contain";
  className?: string;
  placeholderLabel?: string;
}) {
  const [realFailed, setRealFailed] = useState(false);
  const [sampleFailed, setSampleFailed] = useState(false);

  if (src && !realFailed) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        onError={() => setRealFailed(true)}
        className={`${fit === "cover" ? "object-cover" : "object-contain p-4"} ${className}`}
      />
    );
  }

  if (sample && !sampleFailed) {
    return (
      <>
        <Image
          src={sample}
          // Describe it as what it is, so screen readers are not told it is the product.
          alt={alt ? `${SAMPLE_IMAGE_LABEL} (not a photo of this listing)` : ""}
          fill
          sizes={sizes}
          priority={priority}
          onError={() => setSampleFailed(true)}
          className={`object-cover ${className}`}
        />
        {sampleBadgeClassName !== null ? (
          <span
            className={`pointer-events-none absolute z-[1] rounded-md bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 shadow-2xs backdrop-blur-sm ${sampleBadgeClassName}`}
          >
            {SAMPLE_IMAGE_LABEL}
          </span>
        ) : null}
      </>
    );
  }

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#f3f4f3] text-[#8e9893] dark:bg-muted ${className}`}>
      <Package className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
      {placeholderLabel ? <span className="text-[11px] font-medium">{placeholderLabel}</span> : null}
    </div>
  );
}
