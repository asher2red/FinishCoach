import type { Repository } from "../data/repository";
import { createLocalRepository } from "../data/storage";
import { emptyState } from "../domain/model";
import { normalizeSettings } from "../domain/settings";
import { emptyWorkspace, workspaceOf, Workspace } from "../domain/workspace";
import { cloud, projectUrl, publishableKey } from "./client";
import { deviceStorage } from "./device-storage";
import { OfflineError } from "./sync";

export { hasWorkspaceData, workspaceOf } from "../domain/workspace";

export interface RemoteWorkspace {
  revision: number;
  workspace: Workspace;
}
export interface Remote {
  pull(): Promise<RemoteWorkspace | null>;
  /** Returns the new revision, or null when someone else saved first. */
  push(expectedRevision: number, workspace: Workspace): Promise<number | null>;
  /** Permanently deletes the account and its cloud workspace. */
  deleteAccount(): Promise<void>;
}
export interface BaseStore {
  load(): Promise<RemoteWorkspace | null>;
  save(value: RemoteWorkspace): Promise<void>;
  clear(): Promise<void>;
}

export function supabaseRemote(userId: string): Remote {
  async function request(path: string, body?: unknown) {
    const { data, error } = await cloud.auth.getSession();
    if (error || data.session?.user.id !== userId)
      throw new Error("Account session unavailable");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response: Response;
    try {
      response = await fetch(`${projectUrl}/rest/v1/${path}`, {
        method: body ? "POST" : "GET",
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${data.session.access_token}`,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch {
      throw new OfflineError("Workspace server unreachable");
    } finally {
      clearTimeout(timeout);
    }
    if (!response.ok)
      throw new Error(`Workspace request failed (${response.status})`);
    return response.status === 204 ? null : response.json();
  }
  return {
    async pull() {
      const rows = await request(
        `account_workspaces?select=revision,payload&user_id=eq.${encodeURIComponent(userId)}`,
      );
      const entry = rows[0];
      return entry
        ? { revision: entry.revision, workspace: workspaceOf(entry.payload) }
        : null;
    },
    async push(expectedRevision, workspace) {
      return request("rpc/save_account_workspace", {
        expected_revision: expectedRevision,
        workspace: workspaceOf(workspace),
      });
    },
    async deleteAccount() {
      await request("rpc/delete_account", {});
    },
  };
}

export function baseStore(userId: string): BaseStore {
  const key = `finishcoach.sync.base.${userId}`;
  return {
    async load() {
      const value = await deviceStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    },
    async save(value) {
      await deviceStorage.setItem(key, JSON.stringify(value));
    },
    async clear() {
      await deviceStorage.removeItem(key);
    },
  };
}

/** The signed-in account's on-device copy. Earlier versions kept settings in key-value storage. */
export function accountLocalRepository(userId: string): Repository {
  const local = createLocalRepository(`account-${userId}`);
  return {
    async load() {
      const state = await local.load();
      if (state) return state;
      const legacy = await deviceStorage.getItem(
        `finishcoach.settings.${userId}`,
      );
      if (!legacy) return null;
      return {
        ...emptyWorkspace(),
        settings: normalizeSettings(JSON.parse(legacy)),
      };
    },
    commit: (state) => local.commit(state),
  };
}

/** Deletes the account on the server, then everything this device kept for it. */
export async function deleteAccount(userId: string) {
  await supabaseRemote(userId).deleteAccount();
  await createLocalRepository(`account-${userId}`).commit(emptyState());
  await baseStore(userId).clear();
  await deviceStorage.removeItem(`finishcoach.settings.${userId}`);
  await cloud.auth.signOut({ scope: "local" });
}
