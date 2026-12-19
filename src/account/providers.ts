import { LocalizedError } from "../i18n/core";
import { projectUrl, publishableKey } from "./client";

/** Fails with a clear message when a sign-in provider is not enabled in Supabase. */
export async function ensureProvider(provider: "google" | "apple") {
  const availability = await fetch(projectUrl + "/auth/v1/settings", {
    headers: { apikey: publishableKey },
  });
  if (!availability.ok) throw new Error("Could not check login providers");
  const { external } = await availability.json();
  if (external?.[provider] !== true)
    throw new LocalizedError("account.providerUnavailable");
}
