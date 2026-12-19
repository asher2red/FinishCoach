import { createHash } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { signInWithApple } from "../src/account/apple.ios";

const mocks = vi.hoisted(() => ({
  signInAsync: vi.fn(),
  signInWithIdToken: vi.fn(),
  updateUser: vi.fn(),
  ensureProvider: vi.fn(),
}));
vi.mock("expo-apple-authentication", () => ({
  signInAsync: mocks.signInAsync,
  isAvailableAsync: vi.fn(async () => true),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
vi.mock("expo-crypto", () => ({
  randomUUID: () => "raw-nonce",
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digestStringAsync: async (_: string, value: string) =>
    createHash("sha256").update(value).digest("hex"),
}));
vi.mock("../src/account/client", () => ({
  cloud: {
    auth: {
      signInWithIdToken: mocks.signInWithIdToken,
      updateUser: mocks.updateUser,
    },
  },
}));
vi.mock("../src/account/providers", () => ({
  ensureProvider: mocks.ensureProvider,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.signInWithIdToken.mockResolvedValue({ error: null });
  mocks.updateUser.mockResolvedValue({ error: null });
});

it("sends Apple the hashed nonce and Supabase the raw nonce", async () => {
  mocks.signInAsync.mockResolvedValue({
    identityToken: "apple-jwt",
    fullName: { givenName: "Min", middleName: null, familyName: "Kim" },
  });
  await signInWithApple();
  expect(mocks.ensureProvider).toHaveBeenCalledWith("apple");
  expect(mocks.signInAsync.mock.calls[0][0].nonce).toBe(
    createHash("sha256").update("raw-nonce").digest("hex"),
  );
  expect(mocks.signInWithIdToken).toHaveBeenCalledWith({
    provider: "apple",
    token: "apple-jwt",
    nonce: "raw-nonce",
  });
  expect(mocks.updateUser).toHaveBeenCalledWith({
    data: { full_name: "Min Kim", given_name: "Min", family_name: "Kim" },
  });
});

it("treats a cancelled Apple sheet as no-op", async () => {
  mocks.signInAsync.mockRejectedValue({ code: "ERR_REQUEST_CANCELED" });
  await expect(signInWithApple()).resolves.toBeUndefined();
  expect(mocks.signInWithIdToken).not.toHaveBeenCalled();
});

it("surfaces a Supabase sign-in error", async () => {
  mocks.signInAsync.mockResolvedValue({ identityToken: "t", fullName: null });
  mocks.signInWithIdToken.mockResolvedValue({ error: new Error("bad nonce") });
  await expect(signInWithApple()).rejects.toThrow("bad nonce");
  expect(mocks.updateUser).not.toHaveBeenCalled();
});
