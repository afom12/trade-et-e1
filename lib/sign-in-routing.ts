type SignInRedirectInput = {
  isAuthenticated: boolean;
  resetToken?: string;
};

/**
 * Password recovery takes priority over the normal signed-in redirect.
 * A user may open the email in the same browser where an old session exists.
 */
export function shouldRedirectAuthenticatedSignIn({
  isAuthenticated,
  resetToken,
}: SignInRedirectInput) {
  return isAuthenticated && !resetToken;
}
