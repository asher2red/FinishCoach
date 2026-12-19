import { LocalizedError } from "../i18n/core";
import * as SQLite from "expo-sqlite";
import { Repository } from "./repository";
import { emptyState, State } from "../domain/model";
import { normalizeSettings } from "../domain/settings";
export const schema = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS metadata (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS app_settings (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS routines (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS occurrences (id TEXT PRIMARY KEY, routine_id TEXT NOT NULL REFERENCES routines(id), scheduled_at TEXT NOT NULL, payload TEXT NOT NULL, UNIQUE(routine_id, scheduled_at));
CREATE INDEX IF NOT EXISTS occurrence_time ON occurrences(scheduled_at);
CREATE TABLE IF NOT EXISTS logs (id TEXT PRIMARY KEY, routine_id TEXT NOT NULL REFERENCES routines(id), occurrence_id TEXT REFERENCES occurrences(id), completed_at TEXT NOT NULL, deleted_at TEXT, payload TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS log_time ON logs(completed_at);
CREATE UNIQUE INDEX IF NOT EXISTS log_occurrence ON logs(occurrence_id) WHERE deleted_at IS NULL AND occurrence_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS milestones (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), sort_order INTEGER NOT NULL, payload TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS milestone_project ON milestones(project_id, sort_order);
`;
const connections = new Map<
  string,
  ReturnType<typeof SQLite.openDatabaseAsync>
>();
function database(name: string) {
  let connection = connections.get(name);
  if (!connection) {
    connection = SQLite.openDatabaseAsync(name)
      .then(async (db) => {
        await db.execAsync(schema);
        return db;
      })
      .catch((e) => {
        connections.delete(name);
        throw e;
      });
    connections.set(name, connection);
  }
  return connection;
}
/** Each workspace (guest or a signed-in account) owns a separate database file. */
export function createLocalRepository(workspace: string = "guest"): Repository {
  const name =
    workspace === "guest"
      ? "finish-coach-v1.db"
      : `finish-coach-${workspace}.db`;
  return {
    async load() {
      const db = await database(name);
      const version = await db.getFirstAsync<{ version: number }>(
        "SELECT version FROM metadata WHERE id=1",
      );
      if (!version) return null;
      if (version.version !== 1)
        throw new LocalizedError("errors.this.data.version.is.not.supported");
      const s = emptyState();
      const settings = await db.getFirstAsync<{ payload: string }>(
        "SELECT payload FROM app_settings WHERE id=1",
      );
      s.settings = normalizeSettings(
        settings ? JSON.parse(settings.payload) : null,
      );
      for (const key of [
        "routines",
        "projects",
        "occurrences",
        "logs",
        "milestones",
      ] as const) {
        const rows = await db.getAllAsync<{ payload: string }>(
          `SELECT payload FROM ${key}`,
        );
        (s[key] as unknown[]) = rows.map((row) => JSON.parse(row.payload));
      }
      return s;
    },
    async commit(s: State) {
      const db = await database(name);
      await db.withExclusiveTransactionAsync(async (tx) => {
        for (const table of [
          "logs",
          "occurrences",
          "milestones",
          "routines",
          "projects",
        ])
          await tx.runAsync(`DELETE FROM ${table}`);
        for (const r of s.routines)
          await tx.runAsync(
            "INSERT INTO routines VALUES (?,?)",
            r.id,
            JSON.stringify(r),
          );
        for (const p of s.projects)
          await tx.runAsync(
            "INSERT INTO projects VALUES (?,?)",
            p.id,
            JSON.stringify(p),
          );
        for (const o of s.occurrences)
          await tx.runAsync(
            "INSERT INTO occurrences VALUES (?,?,?,?)",
            o.id,
            o.routineId,
            o.scheduledAt,
            JSON.stringify(o),
          );
        for (const l of s.logs)
          await tx.runAsync(
            "INSERT INTO logs VALUES (?,?,?,?,?,?)",
            l.id,
            l.routineId,
            l.plannedOccurrenceId,
            l.completedAt,
            l.deletedAt,
            JSON.stringify(l),
          );
        for (const m of s.milestones)
          await tx.runAsync(
            "INSERT INTO milestones VALUES (?,?,?,?)",
            m.id,
            m.projectId,
            m.sortOrder,
            JSON.stringify(m),
          );
        await tx.runAsync(
          "INSERT INTO metadata VALUES (1,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version",
          s.version,
        );
        await tx.runAsync(
          "INSERT INTO app_settings VALUES (1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
          JSON.stringify(normalizeSettings(s.settings)),
        );
      });
    },
  };
}
export const repository = createLocalRepository();
