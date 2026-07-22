"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  showHome?: boolean;
  className?: string;
}

export function Breadcrumbs({
  items,
  showHome = true,
  className = "",
}: BreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 ${className}`}
    >
      {showHome && (
        <>
          <Link
            href="/"
            className="flex items-center gap-1 text-slate-600 transition-colors hover:text-primary dark:text-slate-300 dark:hover:text-primary"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:inline-block">Home</span>
          </Link>
          {items.length > 0 && <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />}
        </>
      )}

      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={idx} className="flex items-center gap-1.5 min-w-0">
            {isLast || !item.href ? (
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="truncate text-slate-600 transition-colors hover:text-primary dark:text-slate-300 dark:hover:text-primary"
              >
                {item.label}
              </Link>
            )}

            {!isLast && <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />}
          </div>
        );
      })}
    </nav>
  );
}
