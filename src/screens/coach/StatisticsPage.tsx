import { View } from "react-native";
import { localDate, weekStart, addDays } from "../../domain/model";
import { projectDays } from "../../domain/projects";
import { router } from "expo-router";
import { T, Card, CardTitle, Row, Empty } from "../../ui/design";
import { AnalyticsDashboard } from "../../ui/AnalyticsDashboard";
import { useCoach } from "./scope";

/** Statistics: analytics dashboard and project summaries. */
export function StatisticsPage() {
  const { tr, number, localizedDate, count, s, today, c, n } = useCoach();
  return (
    <>
      <AnalyticsDashboard
        state={s}
        date={today}
        period="년"
        filter="전체"
        onDay={(d) => {
          router.replace({
            pathname: "/history",
            params: { date: d },
          });
        }}
      />
      {!s.logs.some((l) => !l.deletedAt) && (
        <Empty
          text={tr(
            "coach.complete.your.first.activity.to.see.statistics.based.on",
          )}
        />
      )}
      <Row>
        {[
          [
            `${n.weeklyDone} / ${n.weeklyGoal}`,
            tr("coach.completed.goal.this.week"),
          ],
          [n.month, tr("coach.activities.this.month")],
          [n.year, tr("coach.activities.this.year")],
          [
            count("units.minuteCount", n.minutes),
            tr("coach.total.activity.time"),
          ],
        ].map(([value, label]) => (
          <View key={label} style={{ flex: 1, minWidth: 160 }}>
            <Card>
              <T big>{value}</T>
              <T>{label}</T>
            </Card>
          </View>
        ))}
      </Row>
      <Card>
        <T big>{tr("coach.activity.over.the.last.6.weeks")}</T>
        {n.trends.map((t) => (
          <View key={t.date} style={{ gap: 7 }}>
            <T>
              {tr("stats.chartPoint", {
                date: localizedDate(new Date(t.date + "T12:00:00")),
                count: number(t.count),
              })}
            </T>
            <View
              style={{
                backgroundColor: c.soft,
                height: 8,
                borderRadius: 4,
              }}
            >
              <View
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: c.accent,
                  width: `${(t.count / Math.max(1, ...n.trends.map((t) => t.count))) * 100}%`,
                }}
              />
            </View>
          </View>
        ))}
      </Card>
      <T big>{tr("coach.completion.by.activity")}</T>
      {s.routines.map((r) => {
        const total = s.occurrences.filter(
          (o) => o.routineId === r.id && o.localDate <= today,
        ).length;
        const count = s.occurrences.filter(
          (o) =>
            o.routineId === r.id &&
            o.localDate <= today &&
            o.status === "completed",
        ).length;
        const weekly = s.logs.filter(
          (l) =>
            !l.deletedAt &&
            l.routineId === r.id &&
            localDate(new Date(l.completedAt)) >= weekStart(today) &&
            localDate(new Date(l.completedAt)) < addDays(weekStart(today), 7),
        ).length;
        return (
          <Card key={r.id} tone="routines">
            <CardTitle icon="routines">{r.title}</CardTitle>
            <T>
              {r.frequencyType === "weekly"
                ? tr("stats.weeklyProgress", {
                    done: weekly,
                    target: r.weeklyTarget ?? 0,
                    rate: Math.round(
                      (weekly / Math.max(1, r.weeklyTarget ?? 0)) * 100,
                    ),
                  })
                : tr("stats.progress", {
                    done: count,
                    target: total,
                    rate: total ? Math.round((count / total) * 100) : 0,
                  })}
            </T>
          </Card>
        );
      })}
      <T big>{tr("coach.completed.projects")}</T>
      {s.projects
        .filter((p) => p.status === "completed" && p.completedAt)
        .map((p) => (
          <Card key={p.id} tone="projects">
            <CardTitle icon="projects">{p.title}</CardTitle>
            <T>{count("projects.elapsed", projectDays(p) ?? 0)}</T>
          </Card>
        ))}
    </>
  );
}
