"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { planSchema } from "@/lib/new-pkgcontroller/policy";
import { api, ErrorMessage, Pager, term, useApi, type Plan } from "./shared";
import { groupPackageOffers, marketplaceOffers } from "@/lib/new-pkgcontroller/catalog";
import { PackageCard } from "./components/PackageCard";
import { PackageEditor } from "./components/PackageEditor";

type PlanInput = ReturnType<typeof planSchema.parse>;
type EditorTarget = Plan | { groupSlug: string; groupName: string } | null;

export function PackageCatalog({ revision, refresh }: { revision: number; refresh: () => void }) {
  const [editor, setEditor] = useState<EditorTarget>(null);
  const [archive, setArchive] = useState<Plan | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [customPage, setCustomPage] = useState(1);
  const standard = useApi<{ packages: Plan[]; total: number }>("/packages?catalog=standard", revision);
  const custom = useApi<{ packages: Plan[]; total: number }>(`/packages?catalog=custom&page=${customPage}&limit=25`, revision);
  const groups = groupPackageOffers(standard.data?.packages ?? []);
  const missingOffers = groups.some(group => group.offers.some(offer => !offer.plan));

  async function run(work: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await work();
      setNotice(message);
      refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save changes.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(data: PlanInput) {
    if (!editor) return;
    const creating = !("id" in editor);
    const saved = await run(
      () => api("/packages", {
        method: creating ? "POST" : "PATCH",
        body: JSON.stringify(creating ? data : { id: editor.id, changes: data }),
      }),
      creating ? "Package created." : "Package updated.",
    );
    if (saved) {
      setEditor(null);
      setCustomPage(1);
    }
  }

  const editingPlan = editor && "id" in editor ? editor : null;
  const initialGroup = editor && !("id" in editor) ? editor.groupSlug : undefined;

  return (
    <section className="space-y-4" aria-label="Package catalog">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Marketplace packages</h2>
          <p className="text-sm text-muted-foreground">
            Manage packages for the five fixed TradeEthiopia marketplaces and All Access.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50">
            <input type="checkbox" checked={showArchived} onChange={event => setShowArchived(event.target.checked)} className="rounded" />
            Show archived
          </label>
          {standard.data && missingOffers && (
            <Button variant="outline" disabled={busy || Boolean(editor)} onClick={() => run(() => api("/seed", { method: "POST" }), "Default billing options added. Existing prices were preserved.")}>
              Set up missing plans
            </Button>
          )}
        </div>
      </div>

      <ErrorMessage message={error || standard.error || custom.error} />
      {notice && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{notice}</p>}

      <Dialog.Root open={Boolean(editor)} onOpenChange={open => { if (!open && !busy) setEditor(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-background p-4 shadow-xl" onPointerDownOutside={event => event.preventDefault()}>
            <Dialog.Title className="sr-only">{editingPlan ? "Edit package" : "Create package"}</Dialog.Title>
            <Dialog.Description className="sr-only">Complete the package details and save your changes.</Dialog.Description>
            <div className="mb-2 flex justify-end"><Dialog.Close asChild><Button variant="ghost" size="icon" disabled={busy} aria-label="Close editor"><X className="h-4 w-4" /></Button></Dialog.Close></div>
            <ErrorMessage message={error} />
            {editor && (
              <PackageEditor
                key={editingPlan?.id ?? `new-${initialGroup}`}
                plan={editingPlan}
                initialGroup={initialGroup}
                sectionName={editor && !("id" in editor) ? editor.groupName : undefined}
                busy={busy}
                onSave={save}
                onCancel={() => setEditor(null)}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {standard.loading ? (
        <p role="status" className="py-10 text-center text-muted-foreground">Loading packages…</p>
      ) : standard.data && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.map(group => (
              <PackageCard
                key={group.slug}
                group={group}
                showArchived={showArchived}
                customOffers={marketplaceOffers(group.slug, custom.data?.packages ?? []).filter(plan => showArchived || plan.isActive)}
                // Also while the list reloads after a save, so an editor never opens on stale values.
                busy={busy || standard.refreshing || custom.refreshing}
                editorOpen={Boolean(editor)}
                onCreate={groupSlug => {
                  setError(null);
                  setEditor({ groupSlug, groupName: group.name });
                }}
                onEdit={plan => {
                  setError(null);
                  setEditor(plan);
                }}
                onArchive={setArchive}
                onRestore={plan => run(() => api("/packages", { method: "PATCH", body: JSON.stringify({ id: plan.id, changes: { isActive: true } }) }), "Package restored.")}
              />
            ))}
          </div>
          {custom.loading && <p role="status">Loading packages...</p>}
          {custom.data && custom.data.total > 25 && <Pager page={customPage} total={custom.data.total} busy={busy || Boolean(editor)} onChange={setCustomPage} />}
        </>
      )}

      <AlertDialog open={Boolean(archive)} onOpenChange={open => { if (!open && !busy) setArchive(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive &ldquo;{archive?.name}&rdquo; {archive && term(archive.termMonths, archive.termDays)}?</AlertDialogTitle>
            <AlertDialogDescription>
              This disables the package for new purchases. Existing subscriptions and sales history are preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorMessage message={error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep package</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={async () => {
              if (archive && await run(() => api(`/packages?id=${encodeURIComponent(archive.id)}`, { method: "DELETE" }), "Package removed from sale.")) {
                setArchive(null);
                setCustomPage(1);
              }
            }}>{busy ? "Archiving…" : "Archive package"}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
