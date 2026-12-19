import { stamp } from "../../domain/model";
import { setProjectStatus } from "../../domain/projects";
import { T, Card, CardTitle, Row, Button, Empty } from "../../ui/design";
import { useCoach } from "./scope";

/** Projects: list, milestones and status changes. */
export function ProjectsPage() {
  const {
    tr,
    localizedDate,
    s,
    today,
    busy,
    mutate,
    setProject,
    setNewMilestoneId,
    setMilestoneDrafts,
  } = useCoach();
  return (
    <>
      <Button
        title={tr("coach.create.project")}
        selected
        onPress={() => {
          setNewMilestoneId(null);
          setMilestoneDrafts([]);
          setProject({
            ...stamp(),
            title: "",
            description: null,
            startedAt: today,
            targetDate: null,
            completedAt: null,
            status: "active",
            completionCriteria: null,
          });
        }}
      />
      {!s.projects.length && (
        <Empty
          text={tr("coach.set.a.finish.line.and.start.with.small.milestones")}
        />
      )}
      {s.projects
        .filter((p) => !p.deletedAt)
        .map((p) => (
          <Card key={p.id} tone="projects">
            <CardTitle icon="projects" big>
              {p.title}
            </CardTitle>
            <T>
              {tr("projects.dateRange", {
                status: {
                  active: tr("coach.in.progress"),
                  paused: tr("coach.on.hold"),
                  completed: tr("common.complete"),
                  cancelled: tr("common.cancel"),
                }[p.status],
                start: localizedDate(new Date(p.startedAt + "T12:00:00")),
                target: p.targetDate
                  ? localizedDate(new Date(p.targetDate + "T12:00:00"))
                  : tr("coach.no.target.date"),
              })}
            </T>
            {!!p.description && <T>{p.description}</T>}
            {!!p.completionCriteria && (
              <T>
                {tr("projects.criteria", {
                  value: p.completionCriteria!,
                })}
              </T>
            )}
            {!!p.completedAt && (
              <T>
                {tr("projects.completedDate", {
                  date: localizedDate(new Date(p.completedAt!)),
                })}
              </T>
            )}
            {s.milestones
              .filter((m) => m.projectId === p.id && !m.deletedAt)
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((m) => (
                <Row key={m.id}>
                  <Button
                    title={`${m.completedAt ? "✓" : "○"} ${m.title}`}
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => {
                        const x = s.milestones.find((x) => x.id === m.id)!;
                        x.completedAt = x.completedAt
                          ? null
                          : new Date().toISOString();
                        x.updatedAt = new Date().toISOString();
                      })
                    }
                  />
                  <Button
                    title={tr("common.delete")}
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => {
                        const x = s.milestones.find((x) => x.id === m.id)!;
                        x.deletedAt = new Date().toISOString();
                        x.updatedAt = x.deletedAt;
                      })
                    }
                  />
                </Row>
              ))}
            <Row>
              <Button
                title={tr("coach.edit.add.milestones")}
                onPress={() => {
                  setProject(p);
                  setMilestoneDrafts(
                    s.milestones
                      .filter((m) => m.projectId === p.id && !m.deletedAt)
                      .sort((a, b) => a.sortOrder - b.sortOrder),
                  );
                  setNewMilestoneId(null);
                }}
              />
              {(["active", "paused", "completed", "cancelled"] as const)
                .filter((status) => status !== p.status)
                .map((status) => (
                  <Button
                    key={status}
                    title={
                      {
                        active: tr("coach.resume.coach"),
                        paused: tr("coach.on.hold"),
                        completed: tr("common.complete"),
                        cancelled: tr("common.cancel"),
                      }[status]
                    }
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => {
                        setProjectStatus(s, p.id, status);
                      })
                    }
                  />
                ))}
            </Row>
          </Card>
        ))}
    </>
  );
}
