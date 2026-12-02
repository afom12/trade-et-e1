import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

type HomeSectionHeaderProps = {
  /** Small uppercase label above the title (e.g. "Curated for your store"). */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** `h2` for page-level sections, `h3` for headers nested inside a card. */
  as?: "h2" | "h3";
  /** `md` for sections on the page background, `sm` for headers inside a card. */
  size?: "md" | "sm";
  titleId?: string;
  /** Overrides the accessible name of the heading when the visible title differs. */
  titleAriaLabel?: string;
  /** Right-aligned "See all" style link. */
  action?: { href: string; label: string };
  /** `arrow-on-phones` renders the action as a round arrow button below `sm` (text link from `sm`). */
  actionStyle?: "link" | "arrow-on-phones";
  /** One short line under the title, shown on phones only (below `sm`). */
  phoneDescription?: ReactNode;
  /** Extra controls (e.g. slider arrows) rendered before the action link. */
  controls?: ReactNode;
  className?: string;
};

const sizes = {
  md: {
    eyebrow: "text-[10px]",
    title: "text-[18px] sm:text-[19px]",
    action: "text-[13px] sm:text-[12.5px]",
  },
  sm: {
    eyebrow: "text-[8.5px] sm:text-[9.5px]",
    title: "text-[14px] sm:text-[15px]",
    action: "text-[11px] sm:text-[12px]",
  },
} as const;

/**
 * Shared header for homepage sections: uppercase eyebrow, bold title and a
 * green "See all" link. One component keeps type scale and spacing identical
 * across every section. It has no client state, so it works in Server Components.
 */
export function HomeSectionHeader({
  eyebrow,
  title,
  as: Heading = "h2",
  size = "md",
  titleId,
  titleAriaLabel,
  action,
  actionStyle = "link",
  phoneDescription,
  controls,
  className = "",
}: HomeSectionHeaderProps) {
  const scale = sizes[size];
  const linkClassName = `shrink-0 font-semibold text-[#144f33] transition-colors hover:text-[#0d3b25] hover:underline ${scale.action}`;

  return (
    <div className={`flex items-end justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        {eyebrow ? (
          <p
            className={`mb-1 flex items-center gap-1 font-semibold uppercase tracking-[0.14em] text-[#5a6e60] sm:mb-0.5 ${scale.eyebrow}`}
          >
            {eyebrow}
          </p>
        ) : null}
        <Heading
          id={titleId}
          aria-label={titleAriaLabel}
          className={`font-bold leading-tight tracking-tight text-[#11181c] ${scale.title}`}
        >
          {title}
        </Heading>
        {phoneDescription ? (
          <p className="mt-1 text-[12px] leading-snug text-[#6b7570] sm:hidden">{phoneDescription}</p>
        ) : null}
      </div>

      {controls || action ? (
        <div className="mb-0.5 flex shrink-0 items-center gap-2">
          {controls}
          {action && actionStyle === "arrow-on-phones" ? (
            <>
              <Link
                href={action.href}
                aria-label={action.label}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e6ebe8] bg-white text-[#142018] shadow-[0_2px_8px_rgba(17,24,28,0.06)] transition hover:border-[#124b30]/40 active:scale-95 sm:hidden"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={action.href} className={`hidden sm:inline ${linkClassName}`}>
                {action.label}
              </Link>
            </>
          ) : action ? (
            <Link href={action.href} className={linkClassName}>
              {action.label}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
