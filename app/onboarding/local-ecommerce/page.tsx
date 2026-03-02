import { CompanyOnboardingForm } from "../_components/company-onboarding-form";

export default function LocalEcommerceOnboardingPage() {
  return (
    <main className="min-h-screen bg-[#f3f6fb] px-4 pb-14 pt-36 dark:bg-[#090d16] sm:px-6 lg:px-10">
      <CompanyOnboardingForm
        track="local_ecommerce"
        title="Local Ecommerce Onboarding"
      />
    </main>
  );
}
