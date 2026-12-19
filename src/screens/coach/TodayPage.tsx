import { View, Text } from "react-native";
import { localDate, weekStart, addDays } from "../../domain/model";
import { undo } from "../../domain/engine";
import { T, Card, CardTitle, Row, Button, Empty } from "../../ui/design";
import { useCoach } from "./scope";

/** Today: progress, today's planned activities and weekly goals. */
export function TodayPage() {
  const {
    tr,
    locale,
    number,
    s,
    today,
    busy,
    mutate,
    c,
    setPage,
    setRoutine,
    completeActivity,
    openLog,
    items,
    done,
    percent,
    title,
    create,
  } = useCoach();
  return (
    <>
      <Card variant="featured">
        <CardTitle icon="today">{tr("coach.today.s.focus")}</CardTitle>
        <Text
          style={{
            color: c.tones.today.ink,
            fontSize: 38,
            fontWeight: "700",
          }}
        >
          {percent}%
        </Text>
        <Text style={{ color: c.tones.today.ink }}>
          {tr("today.summary", {
            done: number(done),
            remaining: number(
              items.filter((o) => o.status === "planned").length,
            ),
            skipped: number(items.filter((o) => o.status === "skipped").length),
          })}
        </Text>
      </Card>
      <Row>
        <View style={{ flex: 1 }}>
          <T big>{tr("coach.today.s.activities")}</T>
        </View>
        <Button title={tr("coach.add.activity")} selected onPress={create} />
      </Row>
      {!items.length && (
        <Empty
          text={tr("coach.add.a.routine.to.start.your.first.activity.you")}
        />
      )}
      {items
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
        .map((o) => (
          <Card key={o.id} tone="today">
            <T>
              {o.status === "completed"
                ? "✓ "
                : o.status === "skipped"
                  ? "↪ "
                  : ""}
              {title(o.routineId)}
            </T>
            <T>
              {new Date(o.scheduledAt).toLocaleTimeString(locale, {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              ·{" "}
              {
                {
                  planned: tr("coach.scheduled"),
                  completed: tr("common.complete"),
                  skipped: tr("coach.skipped.coach"),
                }[o.status]
              }
            </T>
            <Row>
              <Button
                title={tr("coach.details")}
                onPress={() =>
                  setRoutine(
                    s.routines.find((r) => r.id === o.routineId) ?? null,
                  )
                }
              />
              {o.status === "completed" ? (
                <>
                  <Button
                    title={tr("coach.edit.record")}
                    onPress={() =>
                      openLog(
                        s.logs.find((l) => l.id === o.completedLogId) ?? null,
                      )
                    }
                  />
                  <Button
                    title={tr("coach.undo.completion")}
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => undo(s, o.completedLogId!))
                    }
                  />
                </>
              ) : (
                <>
                  <Button
                    title={tr("common.complete")}
                    selected
                    disabled={busy}
                    onPress={() => void completeActivity(o.routineId, o.id)}
                  />
                  <Button
                    title={
                      o.status === "skipped"
                        ? tr("coach.schedule.again")
                        : tr("coach.skip")
                    }
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => {
                        const x = s.occurrences.find((x) => x.id === o.id)!;
                        x.status =
                          x.status === "skipped" ? "planned" : "skipped";
                        x.updatedAt = new Date().toISOString();
                      })
                    }
                  />
                </>
              )}
            </Row>
          </Card>
        ))}
      {s.routines
        .filter(
          (r) =>
            r.frequencyType === "weekly" &&
            r.isActive &&
            !r.deletedAt &&
            r.startDate <= today &&
            (!r.endDate || r.endDate >= today),
        )
        .map((r) => (
          <Card key={r.id} tone="routines">
            <T>
              {tr("routines.weeklyTitle", {
                title: r.title,
                count: number(r.weeklyTarget ?? 0),
              })}
            </T>
            <T>
              {tr("routines.weeklyDone", {
                count: number(
                  s.logs.filter(
                    (l) =>
                      !l.deletedAt &&
                      l.routineId === r.id &&
                      localDate(new Date(l.completedAt)) >= weekStart(today) &&
                      localDate(new Date(l.completedAt)) <
                        addDays(weekStart(today), 7),
                  ).length,
                ),
              })}
            </T>
            <Button
              title={tr("coach.record.activity.now")}
              disabled={busy}
              onPress={() => void completeActivity(r.id)}
            />
          </Card>
        ))}
      <T big>{tr("coach.active.projects")}</T>
      {!s.projects.some((p) => p.status === "active") && (
        <Empty text={tr("coach.add.a.project.you.d.like.to.finish")} />
      )}
      {s.projects
        .filter((p) => p.status === "active")
        .map((p) => (
          <Card key={p.id} tone="projects">
            <CardTitle icon="projects">{p.title}</CardTitle>
            <T>
              {tr("projects.progress", {
                done: number(
                  s.milestones.filter(
                    (m) =>
                      m.projectId === p.id && !m.deletedAt && m.completedAt,
                  ).length,
                ),
                total: number(
                  s.milestones.filter(
                    (m) => m.projectId === p.id && !m.deletedAt,
                  ).length,
                ),
              })}
            </T>
            <Button
              title={tr("coach.view.projects")}
              onPress={() => setPage("프로젝트")}
            />
          </Card>
        ))}
    </>
  );
}
