import SignInClient from "./sign-in-client";

export default async function SignInPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const searchParams = await props.searchParams;
  const resetToken = typeof searchParams.token === "string" ? searchParams.token : undefined;

  return <SignInClient resetToken={resetToken} />;
}
