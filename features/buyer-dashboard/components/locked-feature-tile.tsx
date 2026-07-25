import Link from "next/link";
import { Lock, type LucideIcon } from "lucide-react";

interface LockedFeatureTileProps {
  icon: LucideIcon;
  label: string;
  note: string;
}

export function LockedFeatureTile({ icon: Icon, label, note }: LockedFeatureTileProps) {
  return (
    <Link
      href="/packages"
      className="group relative flex items-center gap-2.5 overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition-all hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-bold text-[#0f172a] dark:text-white">{label}</p>
        <p className="truncate text-[10px] text-slate-400">{note}</p>
      </div>
      <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs dark:bg-slate-800 dark:text-slate-500">
        <Lock className="h-2.5 w-2.5" />
      </div>
    </Link>
  );
}
