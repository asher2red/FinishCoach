import { beforeEach, expect, it, vi } from "vitest";
import { emptyState } from "../src/domain/model";
import { supabaseRemote, workspaceOf } from "../src/account/repository";
import { OfflineError } from "../src/account/sync";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("../src/account/client", () => ({
  cloud: { auth: { getSession: mocks.getSession } },
  projectUrl: "https://example.test",
  publishableKey: "test",
}));
vi.mock("../src/account/device-storage", () => ({
  deviceStorage: { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() },
}));
vi.mock("../src/data/storage", () => ({ createLocalRepository: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.getSession.mockResolvedValue({
    data: { session: { user: { id: "owner" }, access_token: "owner-token" } },
    error: null,
  });
});

it("pulls the workspace revision and pushes with the expected revision", async () => {
  const workspace = workspaceOf(emptyState());
  mocks.fetch
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([{ revision: 3, payload: workspace }]))
    .mockResolvedValueOnce(Response.json(4))
    .mockResolvedValueOnce(Response.json(null));
  const remote = supabaseRemote("owner");
  expect(await remote.pull()).toBeNull();
  expect(await remote.pull()).toEqual({ revision: 3, workspace });
  expect(await remote.push(3, workspace)).toBe(4);
  expect(await remote.push(3, workspace)).toBeNull();
  const [url, init] = mocks.fetch.mock.calls[2];
  expect(url).toBe("https://example.test/rest/v1/rpc/save_account_workspace");
  expect(init.headers.Authorization).toBe("Bearer owner-token");
  expect(JSON.parse(init.body)).toEqual({
    expected_revision: 3,
    workspace,
  });
});

it("reports an unreachable server as offline", async () => {
  mocks.fetch.mockRejectedValueOnce(new TypeError("Network request failed"));
  await expect(supabaseRemote("owner").pull()).rejects.toBeInstanceOf(
    OfflineError,
  );
});

it("never uses another account session to access this workspace", async () => {
  await expect(supabaseRemote("other").pull()).rejects.toThrow(
    "Account session unavailable",
  );
  expect(mocks.fetch).not.toHaveBeenCalled();
});

it("deletes the account through the RPC that returns no content", async () => {
  mocks.fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await supabaseRemote("owner").deleteAccount();
  expect(mocks.fetch.mock.calls[0][0]).toBe(
    "https://example.test/rest/v1/rpc/delete_account",
  );
});
