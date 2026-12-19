import { describe, expect, it, vi } from "vitest";
import {
  emptyState,
  type CompletionLog,
  type PlannedOccurrence,
  type Project,
  type State,
} from "../src/domain/model";
import {
  canonical,
  emptyWorkspace,
  mergeWorkspaces,
  workspaceOf,
  type Workspace,
} from "../src/domain/workspace";
import { createSync, type Apply } from "../src/account/sync";
import type {
  BaseStore,
  Remote,
  RemoteWorkspace,
} from "../src/account/repository";

const at = (minute: number) =>
  new Date(Date.UTC(2026, 11, 1, 0, minute)).toISOString();
const project = (id: string, title: string, minute = 0): Project => ({
  id,
  title,
  description: null,
  startedAt: "2026-12-01",
  targetDate: null,
  completedAt: null,
  status: "active",
  completionCriteria: null,
  createdAt: at(0),
  updatedAt: at(minute),
  deletedAt: null,
});
const occurrence = (
  id: string,
  localDate: string,
  extra: Partial<PlannedOccurrence> = {},
): PlannedOccurrence => ({
  id,
  routineId: "r",
  localDate,
  scheduledAt: `${localDate}T00:00:00.000Z`,
  status: "planned",
  completedLogId: null,
  createdAt: at(0),
  updatedAt: at(0),
  deletedAt: null,
  ...extra,
});
const log = (
  id: string,
  occurrenceId: string | null,
  minute: number,
): CompletionLog => ({
  id,
  routineId: "r",
  plannedOccurrenceId: occurrenceId,
  completedAt: at(minute),
  actualDurationMinutes: null,
  note: null,
  createdAt: at(minute),
  updatedAt: at(minute),
  deletedAt: null,
});
const ws = (patch: Partial<Workspace>): Workspace => ({
  ...emptyWorkspace(),
  ...patch,
});

describe("mergeWorkspaces", () => {
  it("keeps entities created on either device", () => {
    const merged = mergeWorkspaces(
      null,
      ws({ projects: [project("a", "Local")] }),
      ws({ projects: [project("b", "Remote")] }),
    );
    expect(merged.projects.map((p) => p.id).sort()).toEqual(["a", "b"]);
  });

  it("does not resurrect entities removed on one side since the last sync", () => {
    const base = ws({ occurrences: [occurrence("o1", "2026-12-02")] });
    expect(
      mergeWorkspaces(base, ws({}), structuredClone(base)).occurrences,
    ).toEqual([]);
    expect(
      mergeWorkspaces(base, structuredClone(base), ws({})).occurrences,
    ).toEqual([]);
  });

  it("keeps an entity edited locally even when updatedAt was not bumped", () => {
    const base = ws({ projects: [project("a", "Old")] });
    const local = ws({ projects: [project("a", "New")] });
    expect(
      mergeWorkspaces(base, local, structuredClone(base)).projects[0].title,
    ).toBe("New");
    expect(
      mergeWorkspaces(base, structuredClone(base), local).projects[0].title,
    ).toBe("New");
  });

  it("chooses the newer edit when both devices changed the same entity", () => {
    const base = ws({ projects: [project("a", "Old")] });
    const merged = mergeWorkspaces(
      base,
      ws({ projects: [project("a", "Local", 5)] }),
      ws({ projects: [project("a", "Remote", 9)] }),
    );
    expect(merged.projects[0].title).toBe("Remote");
  });

  it("collapses the same planned day generated on two devices", () => {
    const merged = mergeWorkspaces(
      null,
      ws({ occurrences: [occurrence("local", "2026-12-02")] }),
      ws({
        occurrences: [
          occurrence("remote", "2026-12-02", {
            status: "completed",
            completedLogId: "l1",
          }),
        ],
        logs: [log("l1", "remote", 3)],
      }),
    );
    expect(merged.occurrences.map((o) => o.id)).toEqual(["remote"]);
    expect(merged.logs[0].plannedOccurrenceId).toBe("remote");
  });

  it("keeps one completion when both devices completed the same occurrence", () => {
    const o = occurrence("o", "2026-12-02");
    const merged = mergeWorkspaces(
      ws({ occurrences: [o] }),
      ws({
        occurrences: [
          { ...o, status: "completed", completedLogId: "a", updatedAt: at(1) },
        ],
        logs: [log("a", "o", 1)],
      }),
      ws({
        occurrences: [
          { ...o, status: "completed", completedLogId: "b", updatedAt: at(2) },
        ],
        logs: [log("b", "o", 2)],
      }),
    );
    expect(merged.occurrences[0].completedLogId).toBe("b");
    expect(merged.logs.filter((l) => !l.deletedAt).map((l) => l.id)).toEqual([
      "b",
    ]);
  });

  it("is the same result on both devices", () => {
    const base = ws({ occurrences: [occurrence("o", "2026-12-02")] });
    const a = ws({
      occurrences: [
        occurrence("o", "2026-12-02"),
        occurrence("x", "2026-12-03"),
      ],
      projects: [project("p", "A", 4)],
    });
    const b = ws({
      occurrences: [occurrence("y", "2026-12-03")],
      projects: [project("p", "B", 4)],
    });
    expect(canonical(mergeWorkspaces(base, a, b))).toBe(
      canonical(mergeWorkspaces(base, b, a)),
    );
  });

  it("ignores jsonb key order when comparing workspaces", () => {
    const p = project("a", "Same");
    const reordered = Object.fromEntries(
      Object.entries(p).reverse(),
    ) as unknown as Project;
    expect(canonical(ws({ projects: [p] }))).toBe(
      canonical(ws({ projects: [reordered] })),
    );
  });
});

function harness(server: RemoteWorkspace | null) {
  let state: State = emptyState();
  let saved: RemoteWorkspace | null = null;
  const remote = {
    pull: vi.fn(async () => (server ? structuredClone(server) : null)),
    push: vi.fn(async (expected: number, workspace: Workspace) => {
      if ((server?.revision ?? 0) !== expected) return null;
      server = {
        revision: expected + 1,
        workspace: structuredClone(workspace),
      };
      return server.revision;
    }),
    deleteAccount: vi.fn(async () => {}),
  } satisfies Remote;
  const base: BaseStore = {
    load: async () => saved,
    save: async (value) => {
      saved = value;
    },
    clear: async () => {
      saved = null;
    },
  };
  const apply: Apply = async (change) => {
    const next = structuredClone(state);
    change(next);
    state = next;
    return workspaceOf(next);
  };
  return {
    remote,
    sync: createSync(remote, base),
    apply,
    get state() {
      return state;
    },
    set state(value: State) {
      state = value;
    },
    get server() {
      return server;
    },
    set server(value: RemoteWorkspace | null) {
      server = value;
    },
    get base() {
      return saved;
    },
  };
}

describe("createSync", () => {
  it("does not create an empty cloud workspace", async () => {
    const h = harness(null);
    await h.sync.run(h.apply);
    expect(h.remote.push).not.toHaveBeenCalled();
  });

  it("uploads local changes and downloads remote ones", async () => {
    const h = harness({
      revision: 2,
      workspace: ws({ projects: [project("remote", "Remote")] }),
    });
    h.state = { ...emptyState(), projects: [project("local", "Local")] };
    await h.sync.run(h.apply);
    expect(h.state.projects.map((p) => p.id).sort()).toEqual([
      "local",
      "remote",
    ]);
    expect(h.server?.revision).toBe(3);
    expect(h.server?.workspace.projects).toHaveLength(2);
    expect(h.base?.revision).toBe(3);
  });

  it("does not push when nothing changed", async () => {
    const h = harness({
      revision: 1,
      workspace: ws({ projects: [project("a", "A")] }),
    });
    await h.sync.run(h.apply);
    expect(h.remote.push).not.toHaveBeenCalled();
    expect(h.state.projects).toHaveLength(1);
  });

  it("pulls again and merges when another device saved first", async () => {
    const h = harness({ revision: 1, workspace: ws({}) });
    h.state = { ...emptyState(), projects: [project("mine", "Mine")] };
    const push = h.remote.push.getMockImplementation()!;
    h.remote.push.mockImplementationOnce(async (expected, workspace) => {
      h.server = {
        revision: 2,
        workspace: ws({ projects: [project("theirs", "Theirs")] }),
      };
      return push(expected, workspace);
    });
    await h.sync.run(h.apply);
    expect(h.remote.pull).toHaveBeenCalledTimes(2);
    expect(h.server?.workspace.projects.map((p) => p.id).sort()).toEqual([
      "mine",
      "theirs",
    ]);
  });
});
