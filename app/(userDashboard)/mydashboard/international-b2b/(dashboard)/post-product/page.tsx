import { redirect } from "next/navigation";

type PageProps = { searchParams?: Promise<Record<string, string>> };

/** This dashboard moved to a single unified location — see /mydashboard/seller. */
export default async function LegacyRedirectPage(props: PageProps) {
  const params = (await props.searchParams) ?? {};
  const query = new URLSearchParams({ ...params, tab: "international" }).toString();
  redirect(`/mydashboard/seller/post-product?${query}`);
}
