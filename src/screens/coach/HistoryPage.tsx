import { periodKeys } from "../../i18n/labels";
import { View } from "react-native";
import { localDate } from "../../domain/model";
import { undo } from "../../domain/engine";
import { T, Card, Row, Button, Empty } from "../../ui/design";
import { DateField } from "../../ui/DateField";
import { AnalyticsDashboard } from "../../ui/AnalyticsDashboard";
import { AchievementEntry } from "../../ui/Achievements";
import { shiftPeriod } from "../../domain/pickers";
import { Period } from "../../domain/analytics";
import { useCoach } from "./scope";

/** History: achievements entry, filters and completion records. */
export function HistoryPage() {
  const {
    tr,
    locale,
    s,
    today,
    busy,
    mutate,
    openLog,
    period,
    setPeriod,
    date,
    setDate,
    filter,
    setFilter,
    title,
    visibleLogs,
    setVisibleLogs,
    validDate,
    logs,
  } = useCoach();
  return (
    <>
      <AchievementEntry state={s} today={today} />
      <Row>
        {["일", "주", "월", "년"].map((p) => (
          <Button
            key={p}
            title={tr(periodKeys[p as Period])}
            selected={period === p}
            onPress={() => setPeriod(p)}
          />
        ))}
      </Row>
      <DateField
        label={tr("coach.reference.date")}
        value={date}
        onChange={(v) => setDate(v!)}
      />
      <Row>
        <Button
          title={tr("coach.previous")}
          disabled={!validDate}
          onPress={() => setDate(shiftPeriod(date, period, -1))}
        />
        <Button title={tr("navigation.today")} onPress={() => setDate(today)} />
        <Button
          title={tr("coach.next")}
          disabled={!validDate}
          onPress={() => setDate(shiftPeriod(date, period, 1))}
        />
      </Row>
      <Row>
        <Button
          title={tr("common.all")}
          selected={filter === "전체"}
          onPress={() => setFilter("전체")}
        />
        {s.routines.map((r) => (
          <Button
            key={r.id}
            title={r.title}
            selected={filter === r.id}
            onPress={() => setFilter(r.id)}
          />
        ))}
      </Row>
      <AnalyticsDashboard
        state={s}
        date={date}
        period={period as Period}
        filter={filter}
        onDay={(d) => {
          setDate(d);
          setPeriod("일");
        }}
      />
      <T big>{tr("coach.activity.records.by.date")}</T>
      {!logs.length && (
        <Empty text={tr("coach.no.completed.activities.in.this.period")} />
      )}
      {logs.slice(0, visibleLogs).map((l, index) => (
        <View key={l.id} style={{ gap: 10 }}>
          {(index === 0 ||
            localDate(new Date(logs[index - 1].completedAt)) !==
              localDate(new Date(l.completedAt))) && (
            <T big>{localDate(new Date(l.completedAt))}</T>
          )}
          <Card>
            <T>{title(l.routineId)}</T>
            <T>
              {new Date(l.completedAt).toLocaleString(locale)} ·{" "}
              {l.actualDurationMinutes ?? tr("coach.not.entered")}
              {tr("units.minutes")}
            </T>
            {!!l.note && <T>{l.note}</T>}
            <Row>
              <Button title={tr("coach.edit")} onPress={() => openLog(l)} />
              <Button
                title={tr("coach.undo.completion")}
                disabled={busy}
                onPress={() => void mutate((s) => undo(s, l.id))}
              />
            </Row>
          </Card>
        </View>
      ))}
      {logs.length > visibleLogs && (
        <Button
          title={tr("records.showMore", {
            shown: visibleLogs,
            total: logs.length,
          })}
          onPress={() => setVisibleLogs((n) => n + 50)}
        />
      )}
    </>
  );
}
