import { AdminCompanyCreateWizard } from "@/components/admin-company-create-wizard";
import { requireAdminPage } from "@/lib/require-admin";

export default async function AdminNewSupplierPage() {
  await requireAdminPage();
  return <AdminCompanyCreateWizard />;
}
