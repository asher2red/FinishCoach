import type { CompletionLog, Entity, PlannedOccurrence, State } from "./model";

/** The synchronized part of the state. Settings stay on each device. */
export type Workspace = Pick<
  State,
  "version" | "routines" | "occurrences" | "logs" | "projects" | "milestones"
>;
export const collections = [
  "routines",
  "occurrences",
  "logs",
  "projects",
  "milestones",
] as const;

export function workspaceOf(state: Workspace): Workspace {
  const { version, routines, occurrences, logs, projects, milestones } = state;
  return { version, routines, occurrences, logs, projects, milestones };
}

export const emptyWorkspace = (): Workspace => ({
  version: 1,
  routines: [],
  occurrences: [],
  logs: [],
  projects: [],
  milestones: [],
});

export function hasWorkspaceData(state: Workspace) {
  return collections.some((key) => state[key].length > 0);
}

/** JSON with sorted keys: Postgres jsonb does not keep the original key order. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`,
      )
      .join(",")}}`;
  return JSON.stringify(value) ?? "null";
}

/** Order-independent fingerprint of a workspace. */
export function canonical(workspace: Workspace): string {
  const sorted = workspaceOf(workspace);
  for (const key of collections)
    (sorted[key] as Entity[]) = [...(workspace[key] as Entity[])].sort(
      (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
  return stableStringify(sorted);
}

const same = (a: unknown, b: unknown) =>
  stableStringify(a) === stableStringify(b);

function newer<T extends Entity>(a: T, b: T): T {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  // Deterministic tie-break so every device converges on the same winner.
  if (!!a.deletedAt !== !!b.deletedAt) return a.deletedAt ? a : b;
  return stableStringify(a) >= stableStringify(b) ? a : b;
}

function mergeCollection<T extends Entity>(
  base: T[] | undefined,
  local: T[],
  remote: T[],
): T[] {
  const baseById = new Map((base ?? []).map((e) => [e.id, e]));
  const remoteById = new Map(remote.map((e) => [e.id, e]));
  const result: T[] = [];
  const seen = new Set<string>();
  for (const l of local) {
    seen.add(l.id);
    const r = remoteById.get(l.id),
      b = baseById.get(l.id);
    if (r) {
      if (same(l, r)) result.push(l);
      else if (b && same(l, b)) result.push(r);
      else if (b && same(r, b)) result.push(l);
      else result.push(newer(l, r));
    } else if (!b || !same(l, b)) result.push(l); // new, or edited after a remote removal
  }
  for (const r of remote) {
    if (seen.has(r.id)) continue;
    const b = baseById.get(r.id);
    if (!b || !same(r, b)) result.push(r);
  }
  return result;
}

const earlier = (a: Entity, b: Entity) =>
  a.createdAt !== b.createdAt ? a.createdAt < b.createdAt : a.id < b.id;

/** Repairs invariants that independent edits on two devices can break. */
export function normalizeWorkspace(w: Workspace): Workspace {
  const activeLogs = new Map<string, CompletionLog[]>();
  const indexLogs = () => {
    activeLogs.clear();
    for (const log of w.logs)
      if (!log.deletedAt && log.plannedOccurrenceId) {
        const list = activeLogs.get(log.plannedOccurrenceId) ?? [];
        list.push(log);
        activeLogs.set(log.plannedOccurrenceId, list);
      }
  };
  indexLogs();
  const rank = (o: PlannedOccurrence) =>
    o.status === "completed" ? 0 : o.status === "skipped" ? 1 : 2;
  const better = (a: PlannedOccurrence, b: PlannedOccurrence) => {
    if (rank(a) !== rank(b)) return rank(a) < rank(b);
    const la = activeLogs.has(a.id),
      lb = activeLogs.has(b.id);
    if (la !== lb) return la;
    return earlier(a, b);
  };
  // Two devices may generate the same planned day with different ids.
  const replaced = new Map<string, string>();
  for (const keyOf of [
    (o: PlannedOccurrence) => `${o.routineId}:${o.localDate}`,
    (o: PlannedOccurrence) => `${o.routineId}@${o.scheduledAt}`,
  ]) {
    const winners = new Map<string, PlannedOccurrence>();
    for (const o of w.occurrences) {
      const key = keyOf(o),
        current = winners.get(key);
      if (!current) winners.set(key, o);
      else if (better(o, current)) {
        replaced.set(current.id, o.id);
        winners.set(key, o);
      } else replaced.set(o.id, current.id);
    }
    w.occurrences = w.occurrences.filter((o) => !replaced.has(o.id));
  }
  const resolve = (id: string) => {
    while (replaced.has(id)) id = replaced.get(id)!;
    return id;
  };
  const occurrences = new Map(w.occurrences.map((o) => [o.id, o]));
  for (const log of w.logs)
    if (log.plannedOccurrenceId) {
      const id = resolve(log.plannedOccurrenceId);
      log.plannedOccurrenceId = occurrences.has(id) ? id : null;
    }
  indexLogs();
  // One active completion per planned occurrence.
  for (const [occurrenceId, logs] of activeLogs) {
    const o = occurrences.get(occurrenceId)!;
    const keep =
      logs.find((l) => l.id === o.completedLogId) ??
      logs.reduce((a, b) =>
        a.completedAt !== b.completedAt
          ? a.completedAt < b.completedAt
            ? a
            : b
          : a.id < b.id
            ? a
            : b,
      );
    for (const log of logs) if (log !== keep) log.deletedAt = log.updatedAt;
    o.status = "completed";
    o.completedLogId = keep.id;
  }
  for (const o of w.occurrences)
    if (!activeLogs.has(o.id) && o.status === "completed") {
      o.status = "planned";
      o.completedLogId = null;
    }
  return w;
}

/**
 * Three-way merge by entity. `base` is the last workspace both sides agreed on,
 * so an entity missing on one side counts as removed there, not as new on the other.
 */
export function mergeWorkspaces(
  base: Workspace | null,
  local: Workspace,
  remote: Workspace,
): Workspace {
  const merged = emptyWorkspace();
  for (const key of collections)
    (merged[key] as Entity[]) = mergeCollection<Entity>(
      base?.[key],
      local[key],
      remote[key],
    );
  return normalizeWorkspace(JSON.parse(JSON.stringify(merged)));
}
