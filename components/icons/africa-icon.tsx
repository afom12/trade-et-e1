import type { SVGProps } from "react";

/**
 * Simplified outline of the African continent, drawn to match lucide's 24px
 * stroke style (lucide has no Africa icon). Accepts the same className, style
 * and strokeWidth props as a lucide icon and takes its color from `currentColor`.
 */
export function AfricaIcon({ strokeWidth = 1.75, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M8.2 3.6 11.4 2.6 14.8 2.9 15.6 4.2 18.4 4.6 20.2 5.4 21.6 6.8 20.6 9.4 21.2 11 22.8 12 21.4 14.2 19.6 16.2 19 18.8 17.6 21 15.2 22 13.2 22 11.4 20 10.6 16.8 9.6 14.2 7.6 13.6 5.6 13 3.4 11.6 2.4 9.6 2.6 7.4 4.8 5.2Z"
        fill="currentColor"
        fillOpacity={0.14}
      />
    </svg>
  );
}
