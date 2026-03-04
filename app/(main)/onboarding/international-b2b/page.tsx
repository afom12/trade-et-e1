import { CompanyOnboardingForm } from "../_components/company-onboarding-form";
import { OnboardingHero } from "../_components/onboarding-hero";
import { HowItWorks } from "../_components/how-it-works";

export default function InternationalB2BOnboardingPage() {
  return (
    <main className="min-h-screen bg-[#f3f6fb] dark:bg-[#090d16]">
      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-20 pt-32 sm:px-6 lg:px-10">
        <OnboardingHero
          title="Seller Onboarding – International B2B"
          subtitle="Join our global network of verified suppliers and reach international buyers"
        />

        <CompanyOnboardingForm
          track="international_b2b"
          title="International B2B Onboarding"
        />

        <HowItWorks />
      </div>
    </main>
  );
}
