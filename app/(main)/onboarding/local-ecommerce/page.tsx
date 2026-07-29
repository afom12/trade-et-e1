import { CompanyOnboardingForm } from "@/features/onboarding/components/company-onboarding-form";
import { OnboardingHero } from "@/features/onboarding/components/onboarding-hero";
import { HowItWorks } from "@/features/onboarding/components/how-it-works";

type PageProps = { searchParams?: Promise<{ callbackUrl?: string }> };

export default async function LocalEcommerceOnboardingPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <main className="min-h-screen bg-[#f3f6fb] dark:bg-[#090d16]">
      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-20 pt-32 sm:px-6 lg:px-10">
        <OnboardingHero
          title="Seller Onboarding – Local Ecommerce"
          subtitle="Register your local business and start selling to customers across Ethiopia"
        />

        <CompanyOnboardingForm
          track="local_ecommerce"
          title="Local Ecommerce Onboarding"
          redirectTo={params?.callbackUrl}
        />

        <HowItWorks />
      </div>
    </main>
  );
}
