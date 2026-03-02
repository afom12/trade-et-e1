import { CompanyOnboardingForm } from "../_components/company-onboarding-form";

export default function InternationalB2BOnboardingPage() {
  return (
    <main className="min-h-screen bg-[#f3f6fb] px-4 pb-14 pt-36 dark:bg-[#090d16] sm:px-6 lg:px-10">
      <CompanyOnboardingForm
        track="international_b2b"
        title="International B2B Onboarding"
      />
    </main>
  );
}
