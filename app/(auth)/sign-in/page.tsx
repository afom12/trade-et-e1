import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { resolvePostAuthRedirect } from "@/lib/post-auth-redirect";
import SignInClient from "./sign-in-client";

export default async function SignInPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const searchParams = await props.searchParams;
  const resetToken = typeof searchParams.token === "string" ? searchParams.token : undefined;
  const session = await auth.api.getSession({ headers: await headers() });

  if (session?.user?.id) {
    redirect(resolvePostAuthRedirect(searchParams.callbackUrl));
  }

  return <SignInClient resetToken={resetToken} />;
}
