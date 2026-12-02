import { CompanyOnboardingForm } from "@/features/onboarding/components/company-onboarding-form";
import { parseOnboardingMarkets } from "@/lib/seller-onboarding-mode";

type PageProps = { searchParams?: Promise<{ checkout_session?: string; chapa_tx_ref?: string; arifpay_nonce?: string; streams?: string }> };

export default async function GlobalOnboardingPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <main className="min-h-screen bg-[#f3f6fb] px-4 pb-6 pt-4 dark:bg-[#090d16] sm:px-6 sm:pb-14 sm:pt-8 lg:px-10"><CompanyOnboardingForm selectedMarkets={parseOnboardingMarkets(params?.streams, "global_market")} checkoutSessionId={params?.checkout_session} chapaTransactionReference={params?.chapa_tx_ref} arifpayNonce={params?.arifpay_nonce} /></main>;
}
