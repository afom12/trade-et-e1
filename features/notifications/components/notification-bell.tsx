"use client";

import { forwardRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNotifications, type NotificationItem } from "@/features/notifications/hooks/use-notifications";

const subscribeToHydration = () => () => undefined;

interface BellButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  unreadCount: number;
}

const BellButton = forwardRef<HTMLButtonElement, BellButtonProps>(
  ({ className, unreadCount, ...props }, ref) => {
    const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);

    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10",
          className,
        )}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        {...props}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold text-white">
            {badgeText}
          </span>
        )}
      </button>
    );
  }
);
BellButton.displayName = "BellButton";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function NotificationRow({
  notification,
  onOpen,
}: {
  notification: NotificationItem;
  onOpen: (id: string) => void;
}) {
  const unread = !notification.readAt;

  const content = (
    <>
      <span
        className={cn(
          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
          unread ? "bg-emerald-500" : "bg-transparent"
        )}
      />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-xs", unread ? "font-bold text-slate-900 dark:text-white" : "font-semibold text-slate-600 dark:text-slate-300")}>
          {notification.title}
        </span>
        {notification.body && (
          <span className="mt-0.5 block line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
            {notification.body}
          </span>
        )}
        <span className="mt-1 block text-[10px] font-medium text-slate-400 dark:text-slate-500">
          {timeAgo(notification.createdAt)}
        </span>
      </span>
    </>
  );

  const rowClassName = "flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-white/5";

  if (notification.link) {
    return (
      <Link href={notification.link} onClick={() => onOpen(notification.id)} className={rowClassName}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={() => onOpen(notification.id)} className={rowClassName}>
      {content}
    </button>
  );
}

export function NotificationBell({ className }: { className?: string }) {
  const { notifications, unreadCount, markRead, markAllRead, refresh, error } = useNotifications();
  const [open, setOpen] = useState(false);
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );

  // Radix derives aria-controls from React's generated id sequence. Rendering
  // the Popover only after hydration prevents a different server/client tree
  // elsewhere in Navigation from producing mismatched trigger ids.
  if (!hydrated) {
    return <BellButton className={className} unreadCount={unreadCount} />;
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void refresh();
      }}
    >
      <PopoverTrigger asChild>
        <BellButton className={className} unreadCount={unreadCount} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 dark:border-white/10">
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">Notifications</p>
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={unreadCount === 0}
            className="text-[11px] font-bold text-emerald-700 transition hover:text-emerald-800 disabled:cursor-not-allowed disabled:text-slate-300 dark:text-emerald-400 dark:disabled:text-slate-600"
          >
            Mark all read
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {error && (
            <div role="alert" className="px-3.5 py-3 text-xs text-red-600 dark:text-red-400">
              Couldn&apos;t load notifications.
              <button type="button" onClick={() => void refresh()} className="ml-2 font-bold underline">Retry</button>
            </div>
          )}
          {notifications.length === 0 && !error ? (
            <p className="px-3.5 py-8 text-center text-xs font-medium text-slate-400">
              You&apos;re all caught up.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {notifications.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onOpen={(id) => {
                    void markRead(id);
                    // Close so the linked page (e.g. package approvals) is visible right away.
                    if (notification.link) setOpen(false);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
