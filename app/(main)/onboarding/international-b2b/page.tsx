import { CompanyOnboardingForm } from "@/features/onboarding/components/company-onboarding-form";
import { OnboardingHero } from "@/features/onboarding/components/onboarding-hero";
import { HowItWorks } from "@/features/onboarding/components/how-it-works";
import { parseOnboardingMarkets, type SellerMarketId } from "@/lib/seller-onboarding-mode";

type PageProps = { searchParams?: Promise<{ checkout_session?: string; chapa_tx_ref?: string; arifpay_nonce?: string; streams?: string; market?: string }> };

export default async function InternationalB2BOnboardingPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const fallback: SellerMarketId = params?.market === "africa" ? "africa_regional" : params?.market === "global" ? "global_market" : "international_b2b";
  const selectedMarkets = parseOnboardingMarkets(params?.streams, fallback);
  return (
    <main className="min-h-screen bg-[#f3f6fb] dark:bg-[#090d16]">
      <div className="mx-auto max-w-6xl space-y-4 px-4 pb-6 pt-4 sm:space-y-12 sm:px-6 sm:pb-20 sm:pt-8 lg:px-10">
        <OnboardingHero />

        <CompanyOnboardingForm
          selectedMarkets={selectedMarkets}
          checkoutSessionId={params?.checkout_session}
          chapaTransactionReference={params?.chapa_tx_ref}
          arifpayNonce={params?.arifpay_nonce}
        />

        <HowItWorks />
      </div>
    </main>
  );
}
