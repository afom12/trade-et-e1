import { CompanyProfileView } from "@/components/company-profile-view";
import { CompanyProfileEditor } from "@/features/company-dashboard/components/company-profile-editor";
import type { CompanyProfileWorkspace } from "@/features/company-dashboard/server/load-company-profile";

/**
 * The dashboard "Company Profile" section, shared by every seller track.
 *
 * Both halves read from the same Company row: the editor writes the storefront,
 * the view below it shows the verification record and uploaded documents that
 * only an admin can change.
 */
export function CompanyProfileWorkspaceSection({ company }: { company: CompanyProfileWorkspace["company"] }) {
  const verificationStatus = company.verification?.status ?? "NOT_SUBMITTED";

  return (
    <>
      <header className="border-b border-[#eef1f5] px-5 py-5 dark:border-white/10 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#6b7280] dark:text-slate-400">
          Company Profile
        </p>
        <h1 className="mt-1 text-2xl font-bold">{company.displayName}</h1>
        <p className="mt-1 text-xs font-medium text-[#64748b] dark:text-slate-400">
          Edit your public storefront below, then review your verification record.
        </p>
      </header>

      <div className="space-y-6 p-5 md:p-8">
        <CompanyProfileEditor
          company={{
            id: company.id,
            legalName: company.legalName,
            displayName: company.displayName,
            registrationNo: company.registrationNo,
            tinNumber: company.tinNumber,
            countryCode: company.countryCode,
            region: company.region,
            city: company.city,
            addressLine1: company.addressLine1,
            addressLine2: company.addressLine2,
            phone: company.phone,
            email: company.email,
            website: company.website,
            tagline: company.tagline,
            description: company.description,
            logoUrl: company.logoUrl,
            bannerUrl: company.bannerUrl,
            aboutImageUrl: company.aboutImageUrl,
            yearEstablished: company.yearEstablished,
            employeeCount: company.employeeCount,
            facilitiesCount: company.facilitiesCount,
            operatingHours: company.operatingHours,
            onTimeDeliveryRate: company.onTimeDeliveryRate,
            exportMarkets: company.exportMarkets,
            exportCapabilities: company.exportCapabilities,
            companyUpdates: company.companyUpdates,
            certifications: company.certifications,
            whyBuyReasons: company.whyBuyReasons,
            shippingTerms: company.shippingTerms,
            packagingDetails: company.packagingDetails,
            oemCapability: company.oemCapability,
            paymentTerms: company.paymentTerms,
            verificationStatus,
          }}
        />

        <CompanyProfileView
          company={{
            id: company.id,
            legalName: company.legalName,
            displayName: company.displayName,
            businessTrack: company.businessTrack,
            registrationNo: company.registrationNo,
            tinNumber: company.tinNumber,
            countryCode: company.countryCode,
            region: company.region,
            city: company.city,
            addressLine1: company.addressLine1,
            addressLine2: company.addressLine2,
            phone: company.phone,
            email: company.email,
            website: company.website,
            status: company.status,
            isTrustBadge: company.isTrustBadge,
            trustBadgeLevel: company.trustBadgeLevel,
            createdAt: company.createdAt,
            updatedAt: company.updatedAt,
            membersCount: company._count.members,
            documentsCount: company._count.documents,
            verificationStatus,
          }}
          documents={company.documents}
        />
      </div>
    </>
  );
}
