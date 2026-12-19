import { LocalizedError } from "../i18n/core";
import type { State } from "../domain/model";
import {
  canonical,
  emptyWorkspace,
  hasWorkspaceData,
  mergeWorkspaces,
  workspaceOf,
  Workspace,
} from "../domain/workspace";
import type { BaseStore, Remote } from "./repository";

/** Applies a change to the current state through the store's queue and returns the saved workspace. */
export type Apply = (change: (state: State) => void) => Promise<Workspace>;

/** The device could not reach the server; local data stays usable. */
export class OfflineError extends Error {
  name = "OfflineError";
}

export interface SyncSession {
  run(apply: Apply): Promise<void>;
}

export function createSync(remote: Remote, base: BaseStore): SyncSession {
  return {
    async run(apply) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const server = (await remote.pull()) ?? {
          revision: 0,
          workspace: emptyWorkspace(),
        };
        const prior = await base.load();
        const merged = await apply((state) => {
          Object.assign(
            state,
            mergeWorkspaces(
              prior?.workspace ?? null,
              workspaceOf(state),
              server.workspace,
            ),
          );
        });
        if (canonical(merged) === canonical(server.workspace)) {
          await base.save(server);
          return;
        }
        // Never create an empty cloud workspace.
        if (server.revision === 0 && !hasWorkspaceData(merged)) return;
        const revision = await remote.push(server.revision, merged);
        if (revision !== null) {
          await base.save({ revision, workspace: workspaceOf(merged) });
          return;
        }
        // Another device saved first: pull again and merge on top of it.
      }
      throw new LocalizedError("account.conflict");
    },
  };
}
