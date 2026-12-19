import { frequencyKeys } from "../../i18n/labels";
import { saveRoutine } from "../../domain/engine";
import { T, Card, Row, Button, Empty } from "../../ui/design";
import { useCoach } from "./scope";

/** Routines: list, archive and edit entry points. */
export function RoutinesPage() {
  const {
    tr,
    number,
    count,
    s,
    busy,
    mutate,
    setRoutine,
    archive,
    setArchive,
    create,
  } = useCoach();
  return (
    <>
      <Row>
        <Button title={tr("coach.create.routine")} selected onPress={create} />
        <Button
          title={archive ? tr("coach.current.routines") : tr("coach.archive")}
          onPress={() => setArchive(!archive)}
        />
      </Row>
      {!s.routines.filter((r) => Boolean(r.deletedAt) === archive).length && (
        <Empty
          text={tr("coach.choose.an.activity.and.frequency.to.create.your.own")}
        />
      )}
      {s.routines
        .filter((r) => Boolean(r.deletedAt) === archive)
        .map((r) => (
          <Card key={r.id} tone="routines">
            <T big>{r.title}</T>
            <T>
              {tr("routines.summary", {
                frequency:
                  r.frequencyType === "weekly"
                    ? tr("routines.weeklyFrequency", {
                        count: number(r.weeklyTarget ?? 0),
                      })
                    : tr(frequencyKeys[r.frequencyType]),
                duration:
                  r.durationMinutes === null
                    ? tr("coach.not.set")
                    : count("units.minuteCount", r.durationMinutes),
                status: r.isActive ? tr("coach.active") : tr("coach.paused"),
              })}
            </T>
            <Row>
              <Button
                title={tr("coach.details.edit")}
                onPress={() => setRoutine(r)}
              />
              <Button
                title={
                  r.deletedAt
                    ? tr("coach.restore")
                    : r.isActive
                      ? tr("coach.paused")
                      : tr("coach.resume")
                }
                disabled={busy}
                onPress={() =>
                  void mutate((s) =>
                    saveRoutine(s, {
                      ...r,
                      deletedAt: null,
                      isActive: r.deletedAt ? true : !r.isActive,
                    }),
                  )
                }
              />
              {!r.deletedAt && (
                <Button
                  title={tr("coach.archive.coach")}
                  disabled={busy}
                  onPress={() =>
                    void mutate((s) =>
                      saveRoutine(s, {
                        ...r,
                        isActive: false,
                        deletedAt: new Date().toISOString(),
                      }),
                    )
                  }
                />
              )}
            </Row>
          </Card>
        ))}
    </>
  );
}
