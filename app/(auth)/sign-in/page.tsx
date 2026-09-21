import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { resolvePostAuthRedirect } from "@/lib/post-auth-redirect";
import { shouldRedirectAuthenticatedSignIn } from "@/lib/sign-in-routing";
import SignInClient from "./sign-in-client";

export default async function SignInPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const searchParams = await props.searchParams;
  const resetToken = typeof searchParams.token === "string" ? searchParams.token : undefined;
  const resetError = searchParams.error === "INVALID_TOKEN" ? "INVALID_TOKEN" : undefined;
  const passwordReset = searchParams.passwordReset === "success";
  const session = await auth.api.getSession({ headers: await headers() });

  // A reset link must take priority over the normal authenticated-user
  // redirect. People commonly open the email in a browser where they still
  // have a session; redirecting here would skip the reset form and could send
  // an incompletely onboarded account to the business-track chooser instead.
  if (
    shouldRedirectAuthenticatedSignIn({
      isAuthenticated: Boolean(session?.user?.id),
      resetToken,
    })
  ) {
    redirect(resolvePostAuthRedirect(searchParams.callbackUrl));
  }

  return (
    <SignInClient
      key={resetToken ?? (passwordReset ? "password-reset-success" : resetError ?? "auth")}
      resetToken={resetToken}
      resetError={resetError}
      passwordReset={passwordReset}
    />
  );
}
