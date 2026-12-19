import { useRef } from "react";
import { activityKeys, frequencyKeys, weekday } from "../../i18n/labels";
import { formatRaw, LocalizedError } from "../../i18n/core";
import { View, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ProjectMilestone,
  parseLocalDateTime,
  stamp,
} from "../../domain/model";
import { saveRoutine } from "../../domain/engine";
import { saveProjectWithMilestones } from "../../domain/projects";
import { T, Card, Row, Button, Field } from "../../ui/design";
import { EditorScroll } from "../../ui/EditorScroll";
import { DateField } from "../../ui/DateField";
import { TimeField } from "../../ui/TimeField";
import { useCoach, EditorInsets, activities } from "./scope";

/** The routine, project and completion-record editor modal. */
export function Editors() {
  const {
    tr,
    text,
    locale,
    s,
    busy,
    error,
    mutate,
    c,
    routine,
    setRoutine,
    project,
    setProject,
    log,
    setLog,
    newMilestoneId,
    setNewMilestoneId,
    completionTime,
    setCompletionTime,
    milestoneDrafts,
    setMilestoneDrafts,
    change,
    close,
  } = useCoach();
  const projectSavePending = useRef(false);
  return (
    <Modal
      visible={!!routine || !!project || !!log}
      animationType="slide"
      onRequestClose={close}
    >
      <EditorInsets>
        <SafeAreaView
          testID="app-shell"
          style={{ flex: 1, backgroundColor: c.bg }}
        >
          <EditorScroll>
            <View style={{ width: "100%", maxWidth: 640, gap: 18 }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <T big>
                    {routine
                      ? tr("coach.my.routine")
                      : project
                        ? tr("coach.my.project")
                        : tr("coach.edit.activity.record")}
                  </T>
                </View>
                <Button
                  title={tr("common.close")}
                  disabled={busy}
                  onPress={close}
                />
              </Row>
              {!!error && <T>{text(error)}</T>}
              {routine && (
                <>
                  <T>{tr("coach.1.what.would.you.like.to.do")}</T>
                  <Row>
                    {[
                      ...new Set([
                        ...activities,
                        ...s.routines.map((r) => r.category),
                      ]),
                    ].map((a) => (
                      <Button
                        key={a}
                        title={
                          activityKeys[a]
                            ? formatRaw(locale, activityKeys[a])
                            : a
                        }
                        selected={routine.category === a}
                        onPress={() =>
                          change({
                            category: a,
                            title: activityKeys[a]
                              ? formatRaw(locale, activityKeys[a])
                              : a,
                            durationMinutes: ["취침", "기상"].includes(a)
                              ? null
                              : 20,
                          })
                        }
                      />
                    ))}
                  </Row>
                  <Field
                    label={tr("coach.activity.name.you.can.add.your.own")}
                    value={routine.title}
                    onChange={(title) =>
                      change({
                        title,
                        category: title.trim() || "기타",
                      })
                    }
                  />
                  <Field
                    label={tr("coach.description.optional")}
                    multiline
                    value={routine.description ?? ""}
                    onChange={(description) =>
                      change({ description: description || null })
                    }
                  />
                  <T>{tr("coach.2.how.often")}</T>
                  <Row>
                    {(
                      Object.keys(
                        frequencyKeys,
                      ) as (keyof typeof frequencyKeys)[]
                    ).map((f) => (
                      <Button
                        key={f}
                        title={tr(frequencyKeys[f])}
                        selected={routine.frequencyType === f}
                        onPress={() => change({ frequencyType: f })}
                      />
                    ))}
                  </Row>
                  {routine.frequencyType === "weekly" && (
                    <>
                      <T>{tr("coach.weekly.goal.coach")}</T>
                      <Row>
                        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                          <Button
                            key={n}
                            title={tr("routines.goalCount", { count: n })}
                            selected={routine.weeklyTarget === n}
                            onPress={() => change({ weeklyTarget: n })}
                          />
                        ))}
                      </Row>
                      <T>
                        {tr(
                          "coach.weekly.goals.are.not.assigned.to.specific.dates",
                        )}
                      </T>
                    </>
                  )}
                  {routine.frequencyType === "weekdays" && (
                    <Row>
                      {["일", "월", "화", "수", "목", "금", "토"].map(
                        (d, i) => (
                          <Button
                            key={d}
                            title={weekday(locale, i)}
                            selected={routine.preferredDays.includes(i)}
                            onPress={() =>
                              change({
                                preferredDays: routine.preferredDays.includes(i)
                                  ? routine.preferredDays.filter((d) => d !== i)
                                  : [...routine.preferredDays, i],
                              })
                            }
                          />
                        ),
                      )}
                    </Row>
                  )}
                  {!["취침", "기상"].includes(routine.category) && (
                    <Row>
                      {[10, 15, 20, 30, 45, 60].map((n) => (
                        <Button
                          key={n}
                          title={tr("units.duration", { minutes: n })}
                          selected={routine.durationMinutes === n}
                          onPress={() => change({ durationMinutes: n })}
                        />
                      ))}
                    </Row>
                  )}
                  {!["취침", "기상"].includes(routine.category) && (
                    <Field
                      label={tr("coach.duration.minutes.optional")}
                      numeric
                      value={
                        routine.durationMinutes === null
                          ? ""
                          : String(routine.durationMinutes)
                      }
                      onChange={(v) =>
                        change({
                          durationMinutes: v === "" ? null : Number(v),
                        })
                      }
                    />
                  )}
                  <DateField
                    label={
                      routine.frequencyType === "once"
                        ? tr("coach.activity.date")
                        : tr("coach.start.date")
                    }
                    value={routine.startDate}
                    onChange={(v) => change({ startDate: v! })}
                  />
                  {routine.frequencyType !== "once" && (
                    <DateField
                      label={tr("coach.end.date.optional")}
                      value={routine.endDate}
                      optional
                      min={routine.startDate}
                      onChange={(endDate) => change({ endDate })}
                    />
                  )}
                  {routine.frequencyType !== "weekly" && (
                    <>
                      <TimeField
                        label={tr("coach.notification.and.target.time")}
                        value={routine.reminderTime}
                        optional
                        onChange={(reminderTime) => change({ reminderTime })}
                      />
                      <T>
                        {tr(
                          "coach.leave.blank.to.schedule.at.9.am.without.notifications",
                        )}
                      </T>
                    </>
                  )}
                  <Button
                    title={tr("coach.save.routine")}
                    selected
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => saveRoutine(s, routine)).then((ok) => {
                        if (ok) setRoutine(null);
                      })
                    }
                  />
                </>
              )}
              {project && (
                <>
                  <Field
                    label={tr("coach.project.title")}
                    value={project.title}
                    onChange={(title) => setProject({ ...project, title })}
                  />
                  <Field
                    label={tr("coach.description")}
                    multiline
                    value={project.description ?? ""}
                    onChange={(description) =>
                      setProject({
                        ...project,
                        description: description || null,
                      })
                    }
                  />
                  <DateField
                    label={tr("coach.project.start.date")}
                    value={project.startedAt}
                    onChange={(v) => setProject({ ...project, startedAt: v! })}
                  />
                  <DateField
                    label={tr("coach.project.target.date.optional")}
                    value={project.targetDate}
                    optional
                    min={project.startedAt}
                    onChange={(targetDate) =>
                      setProject({ ...project, targetDate })
                    }
                  />
                  <Field
                    label={tr("coach.finish.criteria.coach")}
                    multiline
                    value={project.completionCriteria ?? ""}
                    onChange={(completionCriteria) =>
                      setProject({
                        ...project,
                        completionCriteria: completionCriteria || null,
                      })
                    }
                  />
                  {milestoneDrafts.map((m, index) => (
                    <Card key={m.id}>
                      <Field
                        label={tr("projects.milestones.label", {
                          number: index + 1,
                        })}
                        autoFocus={m.id === newMilestoneId}
                        value={m.title}
                        onChange={(title) =>
                          setMilestoneDrafts((ms) =>
                            ms.map((x) =>
                              x.id === m.id ? { ...x, title } : x,
                            ),
                          )
                        }
                      />
                      <Row>
                        <Button
                          title={tr("coach.move.up")}
                          disabled={index === 0}
                          onPress={() =>
                            setMilestoneDrafts((ms) => {
                              const next = [...ms];
                              [next[index - 1], next[index]] = [
                                next[index],
                                next[index - 1],
                              ];
                              return next;
                            })
                          }
                        />
                        <Button
                          title={tr("coach.move.down")}
                          disabled={index === milestoneDrafts.length - 1}
                          onPress={() =>
                            setMilestoneDrafts((ms) => {
                              const next = [...ms];
                              [next[index + 1], next[index]] = [
                                next[index],
                                next[index + 1],
                              ];
                              return next;
                            })
                          }
                        />
                        <Button
                          title={tr("projects.milestones.delete", {
                            number: index + 1,
                          })}
                          disabled={busy}
                          onPress={() =>
                            setMilestoneDrafts((items) =>
                              items.filter((item) => item.id !== m.id),
                            )
                          }
                        />
                      </Row>
                    </Card>
                  ))}
                  <Button
                    title={tr("projects.milestones.add")}
                    disabled={busy}
                    onPress={() => {
                      const item: ProjectMilestone = {
                        ...stamp(),
                        projectId: project.id,
                        title: "",
                        sortOrder: milestoneDrafts.length,
                        completedAt: null,
                      };
                      setMilestoneDrafts((items) => [...items, item]);
                      setNewMilestoneId(item.id);
                    }}
                  />
                  <T>
                    {tr(
                      "coach.add.milestones.then.save.them.together.name.or.delete",
                    )}
                  </T>
                  <Button
                    title={tr("coach.save.project")}
                    selected
                    disabled={busy}
                    onPress={() => {
                      if (projectSavePending.current) return;
                      projectSavePending.current = true;
                      void mutate((s) => {
                        saveProjectWithMilestones(s, project, milestoneDrafts);
                      })
                        .then((ok) => {
                          if (ok) {
                            setProject(null);
                            setNewMilestoneId(null);
                          }
                        })
                        .finally(() => {
                          projectSavePending.current = false;
                        });
                    }}
                  />
                </>
              )}
              {log && (
                <>
                  <DateField
                    label={tr("coach.completion.date")}
                    value={completionTime.slice(0, 10)}
                    onChange={(v) =>
                      setCompletionTime(v + completionTime.slice(10))
                    }
                  />
                  <TimeField
                    label={tr("coach.completion.time")}
                    value={completionTime.slice(11)}
                    onChange={(v) =>
                      setCompletionTime(completionTime.slice(0, 11) + v)
                    }
                  />
                  <Field
                    label={tr("coach.actual.duration.minutes")}
                    numeric
                    value={
                      log.actualDurationMinutes === null
                        ? ""
                        : String(log.actualDurationMinutes)
                    }
                    onChange={(v) =>
                      setLog({
                        ...log,
                        actualDurationMinutes: v === "" ? null : Number(v),
                      })
                    }
                  />
                  <Field
                    label={tr("coach.notes")}
                    multiline
                    value={log.note ?? ""}
                    onChange={(note) => setLog({ ...log, note: note || null })}
                  />
                  <Button
                    title={tr("coach.save.record")}
                    selected
                    disabled={busy}
                    onPress={() =>
                      void mutate((s) => {
                        const completedAt = parseLocalDateTime(completionTime);
                        if (
                          log.actualDurationMinutes !== null &&
                          (!Number.isFinite(log.actualDurationMinutes) ||
                            log.actualDurationMinutes < 0)
                        )
                          throw new LocalizedError("errors.check.the.duration");
                        const i = s.logs.findIndex(
                          (l) => l.id === log.id && !l.deletedAt,
                        );
                        if (i < 0)
                          throw new LocalizedError("coach.no.records.found");
                        s.logs[i] = {
                          ...log,
                          completedAt,
                          updatedAt: new Date().toISOString(),
                        };
                      }).then((ok) => {
                        if (ok) setLog(null);
                      })
                    }
                  />
                </>
              )}
            </View>
          </EditorScroll>
        </SafeAreaView>
      </EditorInsets>
    </Modal>
  );
}
