import prisma from "@/lib/prisma";

/**
 * Finds the best address to notify a company on.
 *
 * Prefers the company's own contact email, falling back to the account email
 * of an active OWNER (then any active member) so a company that never filled
 * in a contact address still hears about verification decisions.
 */
export async function resolveCompanyNotifyEmail(companyId: string): Promise<string | null> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      email: true,
      members: {
        where: { status: "ACTIVE" },
        select: { role: true, user: { select: { email: true } } },
      },
    },
  });

  if (!company) return null;
  if (company.email) return company.email;

  const owner = company.members.find((m) => m.role === "OWNER" && m.user?.email);
  if (owner?.user?.email) return owner.user.email;

  const anyMember = company.members.find((m) => m.user?.email);
  return anyMember?.user?.email ?? null;
}
