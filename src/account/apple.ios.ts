import * as AppleAuthentication from "expo-apple-authentication";
import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from "expo-crypto";
import { cloud } from "./client";
import { ensureProvider } from "./providers";

export const appleSignInAvailable = () =>
  AppleAuthentication.isAvailableAsync();

/** Native Sign in with Apple, exchanged for a Supabase session. */
export async function signInWithApple() {
  await ensureProvider("apple");
  // Apple receives the SHA-256 of the nonce; Supabase checks it against the raw value.
  const rawNonce = randomUUID();
  const hashedNonce = await digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    rawNonce,
  );
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_REQUEST_CANCELED") return;
    throw error;
  }
  if (!credential.identityToken)
    throw new Error("Apple did not return an identity token");
  const { error } = await cloud.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error) throw error;
  // Apple sends the name only on the first authorization; keep it on the account.
  const name = credential.fullName;
  if (name?.givenName || name?.familyName) {
    const full_name = [name.givenName, name.middleName, name.familyName]
      .filter(Boolean)
      .join(" ");
    await cloud.auth
      .updateUser({
        data: {
          full_name,
          given_name: name.givenName,
          family_name: name.familyName,
        },
      })
      .catch(() => {});
  }
}
