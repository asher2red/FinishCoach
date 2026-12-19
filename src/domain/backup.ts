import { LocalizedError } from "../i18n/core";
import { localDate, type State } from "./model";
import {
  collections,
  mergeWorkspaces,
  workspaceOf,
  type Workspace,
} from "./workspace";

const app = "finish-coach";
const format = 1;

export interface Backup {
  app: typeof app;
  format: typeof format;
  exportedAt: string;
  workspace: Workspace;
}

export function backupFileName(now = new Date()) {
  return `finish-coach-backup-${localDate(now)}.json`;
}

export function serializeBackup(state: State, now = new Date()): string {
  const backup: Backup = {
    app,
    format,
    exportedAt: now.toISOString(),
    workspace: workspaceOf(state),
  };
  return JSON.stringify(backup, null, 2);
}

const isEntity = (value: unknown) =>
  !!value &&
  typeof value === "object" &&
  typeof (value as { id?: unknown }).id === "string" &&
  typeof (value as { updatedAt?: unknown }).updatedAt === "string";

export function parseBackup(text: string): Workspace {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new LocalizedError("backup.invalid");
  }
  const backup = data as Partial<Backup> | null;
  if (!backup || backup.app !== app || typeof backup.format !== "number")
    throw new LocalizedError("backup.invalid");
  if (backup.format > format || backup.workspace?.version !== 1)
    throw new LocalizedError("backup.unsupported");
  const workspace = backup.workspace;
  for (const key of collections)
    if (
      !Array.isArray(workspace[key]) ||
      !(workspace[key] as unknown[]).every(isEntity)
    )
      throw new LocalizedError("backup.invalid");
  return workspaceOf(workspace);
}

/** Adds a backup to the current data. Existing entries keep whichever copy was edited last. */
export function restoreBackup(state: State, backup: Workspace) {
  Object.assign(state, mergeWorkspaces(null, workspaceOf(state), backup));
}
