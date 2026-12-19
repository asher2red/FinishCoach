import { describe, expect, it } from "vitest";
import { emptyState, stamp, type Project } from "../src/domain/model";
import {
  backupFileName,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from "../src/domain/backup";

const project = (title: string, updatedAt: string): Project => ({
  ...stamp(),
  title,
  description: null,
  startedAt: "2026-12-01",
  targetDate: null,
  completedAt: null,
  status: "active",
  completionCriteria: null,
  updatedAt,
});

describe("backup", () => {
  it("round-trips the workspace without device settings", () => {
    const s = emptyState();
    s.projects.push(project("Book", "2026-12-01T00:00:00.000Z"));
    const text = serializeBackup(s, new Date("2026-12-20T03:00:00Z"));
    expect(JSON.parse(text)).not.toHaveProperty("workspace.settings");
    expect(parseBackup(text).projects).toEqual(s.projects);
  });

  it("rejects files that are not a Finish Coach backup", () => {
    expect(() => parseBackup("not json")).toThrow();
    expect(() => parseBackup(JSON.stringify({ app: "other" }))).toThrow();
    expect(() =>
      parseBackup(
        JSON.stringify({
          app: "finish-coach",
          format: 1,
          workspace: { version: 1, routines: [{}] },
        }),
      ),
    ).toThrow();
  });

  it("rejects backups from a newer format", () => {
    const s = JSON.parse(serializeBackup(emptyState()));
    s.format = 2;
    expect(() => parseBackup(JSON.stringify(s))).toThrow();
  });

  it("merges a backup into current data, keeping the latest edit", () => {
    const current = emptyState();
    const shared = project("Edited later", "2026-12-10T00:00:00.000Z");
    current.projects.push(shared);
    const backup = emptyState();
    backup.projects.push(
      { ...shared, title: "Older copy", updatedAt: "2026-12-01T00:00:00.000Z" },
      project("Only in backup", "2026-12-02T00:00:00.000Z"),
    );
    restoreBackup(current, parseBackup(serializeBackup(backup)));
    expect(current.projects.map((p) => p.title).sort()).toEqual([
      "Edited later",
      "Only in backup",
    ]);
    expect(current.settings).toBeDefined();
  });

  it("names the file with the local date", () => {
    expect(backupFileName(new Date(2026, 11, 20, 9))).toBe(
      "finish-coach-backup-2026-12-20.json",
    );
  });
});
