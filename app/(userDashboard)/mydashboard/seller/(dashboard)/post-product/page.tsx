import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AlertTriangle } from "lucide-react";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import prisma from "@/lib/prisma";
import { PostProductWizard } from "@/features/company-dashboard/components/post-product-wizard";
import { ListingsPanel } from "@/features/company-dashboard/components/listings-panel";
import { SubscriptionFeatureGate } from "@/features/company-dashboard/components/subscription-feature-gate";
import { PostMarketplaceChooser } from "@/features/company-dashboard/components/post-marketplace-chooser";
import { PackageAccessRefresh } from "@/features/company-dashboard/components/package-access-refresh";
import { reconcileNewPkgCheckouts } from "@/lib/new-pkgcontroller/stripe-checkout";
import { getSellerPackageOverview } from "@/lib/seller-package-overview";
import {
  MARKETPLACE_TAB,
  marketplaceFromTab,
  type SellerMarketplace,
  type SellerMarketplaceOverview,
} from "@/lib/seller-package-display";
import { isEthiopiaCountry } from "@/lib/seller-country-markets";
import { packagesHrefFrom } from "@/lib/seller-return-to";
import { trialBlockMessage, trialOfferText } from "@/lib/seller-trial";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

const PENDING_DESCRIPTION =
  "Your package request is waiting for activation. Posting unlocks as soon as payment is confirmed — check its status on the Packages page.";
const EXPIRED_DESCRIPTION =
  "Your package has expired. Purchase a new package and complete payment confirmation to resume posting. Existing products are preserved and still count toward your new listing allowance.";

const MARKETPLACE_COPY: Record<SellerMarketplace, { label: string; locked: string; note?: string }> = {
  INTERNATIONAL_B2B: {
    label: "International B2B",
    locked: "Choose an International B2B seller package to create global export listings.",
  },
  AFRICA_B2B: {
    label: "Africa Regional",
    locked: "Choose an Africa Regional seller package to list products on the Africa marketplace.",
    note: "Your posts show on the Africa marketplace while your Africa Regional package is active. Africa Regional has its own post limit from your Africa Regional packages.",
  },
  GLOBAL_MARKET: {
    label: "Global Market",
    locked: "Choose a Global Market seller package to list products for buyers worldwide.",
    note: "Your posts show on the Global Market while your Global Market package is active. Global Market has its own post limit from your Global Market packages.",
  },
  LOCAL_B2B: {
    label: "Local B2B",
    locked: "Choose a Local B2B seller package to post listings on the domestic wholesale marketplace.",
  },
  LOCAL_SHOP: {
    label: "Local Market",
    locked: "Choose a Local Market seller package to post retail ads for consumers across Ethiopia.",
  },
};

export default async function PostProductPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, undefined, params?.companyId);
  // A paid card package must unlock posting even if its webhook never arrived.
  await reconcileNewPkgCheckouts(companyId);

  const [marketplaces, company] = await Promise.all([
    getSellerPackageOverview(companyId),
    prisma.company.findUnique({
      where: { id: companyId },
      select: { displayName: true, phone: true, email: true, countryCode: true },
    }),
  ]);

  const isEth = isEthiopiaCountry(company?.countryCode);
  // Ethiopian sellers may post in every marketplace; others only cross-border.
  const countryMarketplaces = marketplaces.filter((m) =>
    isEth || (m.marketplace !== "LOCAL_B2B" && m.marketplace !== "LOCAL_SHOP")
  );

  const hasPending = (overview: SellerMarketplaceOverview) => overview.packages.some((pkg) => pkg.status === "PENDING");
  const hasExpired = (overview: SellerMarketplaceOverview) => overview.packages.some((pkg) => pkg.status === "EXPIRED");
  // Stacked post limits shrink when any active package ends, so refresh then.
  const expiryTimes = countryMarketplaces.flatMap((overview) => overview.packages.flatMap((pkg) => (pkg.endsAt ? [Date.parse(pkg.endsAt)] : [])));
  // Packages opens on this marketplace and, after payment, brings the seller back here to post.
  const packagesHrefFor = (marketplace: SellerMarketplace) =>
    packagesHrefFrom(companyId, `/mydashboard/seller/post-product?companyId=${companyId}&tab=${MARKETPLACE_TAB[marketplace]}`, { marketplace });

  const marketplaceContent = (overview: SellerMarketplaceOverview): ReactNode => {
    const { label, locked, note } = MARKETPLACE_COPY[overview.marketplace];
    // Local B2B and Local Market both post LocalProduct listings; the rest post B2bProduct.
    const kind = overview.track === "LOCAL_B2B" || overview.marketplace === "LOCAL_SHOP" ? "local" : "b2b";
    // Every post records its marketplace so it uses only that marketplace's allowance.
    const postMarketplace = overview.marketplace;
    const packagesHref = packagesHrefFor(overview.marketplace);
    const trial = overview.trial;
    const trialMarketplace = trial ? overview.marketplace : null;
    if (!overview.canPost) {
      return (
        <SubscriptionFeatureGate
          title={`Unlock ${label} Product Posting`}
          description={
            hasPending(overview)
              ? PENDING_DESCRIPTION
              : trialMarketplace && trial?.status === "ENDED"
                ? trialBlockMessage(trialMarketplace, trial)
                : hasExpired(overview)
                  ? EXPIRED_DESCRIPTION
                  : locked
          }
          packagesHref={packagesHref}
        />
      );
    }
    return (
      <>
        {trialMarketplace && trial?.status === "ACTIVE" && overview.remaining > 0 && (
          <p className="mx-auto w-full max-w-5xl rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-100">
            {trialOfferText(trialMarketplace, trial.endsOn, trial.posts)}
          </p>
        )}
        {note && (
          <p className="mx-auto w-full max-w-5xl rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            {note}
          </p>
        )}
        {overview.remaining > 0 ? (
          <PostProductWizard
            kind={kind}
            companyId={companyId}
            companyName={company?.displayName ?? ""}
            defaultPhone={company?.phone ?? ""}
            defaultEmail={company?.email ?? ""}
            marketplaceLabel={overview.marketplace === "INTERNATIONAL_B2B" || overview.marketplace === "LOCAL_B2B" ? undefined : label}
            marketplace={postMarketplace}
          />
        ) : trialMarketplace && trial ? (
          <TrialUsedNotice
            label={label}
            endsOn={trial.endsOn}
            posts={trial.posts}
            listingsHref={`/mydashboard/seller/listings?marketplace=${overview.marketplace}&companyId=${companyId}`}
            packagesHref={packagesHref}
          />
        ) : (
          <ListingLimitNotice
            label={label}
            maxListings={overview.maxListings}
            listingsHref={`/mydashboard/seller/listings?marketplace=${overview.marketplace}&companyId=${companyId}`}
            packagesHref={packagesHref}
          />
        )}
        <MyPostsSection>
          <ListingsPanel companyId={companyId} kind={kind} marketplace={postMarketplace} />
        </MyPostsSection>
      </>
    );
  };

  const content = Object.fromEntries(
    countryMarketplaces.map((overview) => [overview.marketplace, marketplaceContent(overview)]),
  ) as Record<SellerMarketplace, ReactNode>;

  const requestedMarketplace = marketplaceFromTab(params?.tab);
  const initialMarketplace =
    requestedMarketplace && countryMarketplaces.some((m) => m.marketplace === requestedMarketplace)
      ? requestedMarketplace
      : countryMarketplaces[0]?.marketplace ?? null;

  return (
    <div className="px-3 py-4 sm:p-5 md:p-8">
      <PackageAccessRefresh
        pending={countryMarketplaces.some(hasPending)}
        nextExpiry={expiryTimes.length ? new Date(Math.min(...expiryTimes)).toISOString() : null}
      />
      <PostMarketplaceChooser
        companyId={companyId}
        initialMarketplace={initialMarketplace}
        marketplaces={countryMarketplaces}
        content={content}
      />
    </div>
  );
}

/** Shown instead of the form once the free trial posts are used. */
function TrialUsedNotice({
  label,
  endsOn,
  posts,
  listingsHref,
  packagesHref,
}: {
  label: string;
  endsOn: string;
  posts: number;
  listingsHref: string;
  packagesHref: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        <p className="font-semibold">You&apos;ve used your free trial {posts === 1 ? "post" : "posts"}.</p>
        <p className="mt-1">
          <Link href={packagesHref} className="font-semibold underline">Buy {/^[aeiou]/i.test(label) ? "an" : "a"} {label} package</Link> to post more.
          Your trial {posts === 1 ? "post stays" : "posts stay"} on the marketplace and in{" "}
          <Link href={listingsHref} className="font-semibold underline">My Listings</Link>, and you can edit {posts === 1 ? "it" : "them"} until {endsOn}.
        </p>
      </div>
    </div>
  );
}

/** Shown instead of the form when every post in the marketplace's packages is used. */
function ListingLimitNotice({
  label,
  maxListings,
  listingsHref,
  packagesHref,
}: {
  label: string;
  maxListings: number;
  listingsHref: string;
  packagesHref: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        <p className="font-semibold">You&apos;ve used every post on {label} ({maxListings} of {maxListings}).</p>
        <p className="mt-1">
          Deleting or archiving posts doesn&apos;t give posts back.{" "}
          <Link href={packagesHref} className="font-semibold underline">Upgrade or buy another package</Link> to post more. Post
          limits from your active packages add up. Your existing posts stay in{" "}
          <Link href={listingsHref} className="font-semibold underline">My Listings</Link>.
        </p>
      </div>
    </div>
  );
}

/** The company's posts for this track, with edit / archive / delete. */
function MyPostsSection({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="my-posts-heading" className="mx-auto mt-8 w-full max-w-5xl">
      <h2 id="my-posts-heading" className="mb-1 text-lg font-bold text-slate-900 dark:text-white">
        My posts
      </h2>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Edit, archive or delete your posts, including approved ones. Editing an approved post sends it back for a quick review before it goes live again.
      </p>
      {children}
    </section>
  );
}
