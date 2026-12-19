// Sign in with Apple is offered only in the iOS app (App Store Review Guideline 4.8).
export const appleSignInAvailable = async () => false;

export async function signInWithApple(): Promise<void> {
  throw new Error("Sign in with Apple is only available on iOS");
}
