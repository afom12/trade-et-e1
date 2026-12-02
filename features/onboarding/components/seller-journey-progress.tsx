import { Check } from "lucide-react";
import { SELLER_JOURNEY_STEPS, type SellerJourneyStep } from "@/lib/seller-onboarding-journey";

/** Packages → Payment → Business details → Dashboard, with the current step highlighted. */
export function SellerJourneyProgress({
  current,
  skipPayment = false,
}: {
  current: SellerJourneyStep;
  /** Free and local-only carts have no online payment step. */
  skipPayment?: boolean;
}) {
  const steps = SELLER_JOURNEY_STEPS.filter(step => !(skipPayment && step === "Payment"));
  const currentIndex = steps.indexOf(current);
  return (
    <ol aria-label="Seller setup progress" className="mx-auto mb-4 flex w-full max-w-3xl items-start gap-2 sm:mb-6">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={step} aria-current={active ? "step" : undefined} className="flex flex-1 flex-col gap-2">
            <span className={`h-1.5 rounded-full ${index <= currentIndex ? "bg-[#005a36]" : "bg-slate-200 dark:bg-slate-700"}`} />
            <span
              className={`flex items-center gap-1 text-xs font-semibold ${
                active ? "text-slate-950 dark:text-white" : done ? "text-[#005a36] dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"
              }`}
            >
              {done && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />}
              <span>
                <span className="hidden sm:inline">{index + 1}. </span>
                {step}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
