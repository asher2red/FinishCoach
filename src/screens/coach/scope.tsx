import { todayProgress } from "../../domain/today";
import { type AppMessage } from "../../i18n/core";
import { useI18n } from "../../i18n/context";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useRef,
} from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useStore } from "../../data/context";
import {
  Routine,
  Project,
  CompletionLog,
  ProjectMilestone,
  stamp,
  localDate,
} from "../../domain/model";
import { complete, stats } from "../../domain/engine";
import { useLocalSearchParams } from "expo-router";
import { useAppTheme } from "../../ui/useAppTheme";
import { navigateToPage } from "../../navigation/menu";
import { completionFeedback } from "../../services/haptics";
import { periodRange, Period } from "../../domain/analytics";

export const EditorInsets =
  Platform.OS === "web" ? React.Fragment : SafeAreaProvider;
export const activities = [
  "독서",
  "운동",
  "일기",
  "프로젝트 작업",
  "공부",
  "취침",
  "기상",
  "기타",
];

/** All state and actions shared by the Coach screen sections. */
export function useCoachScope(section: string) {
  const {
    t: tr,
    text,
    locale,
    number,
    date: localizedDate,
    count,
    hydrated,
  } = useI18n();

  const {
    state: s,
    today,
    ready,
    busy,
    error,
    notice,
    mutate,
    reload,
    clearError,
  } = useStore();
  const c = useAppTheme();
  const page = section;
  const setPage = navigateToPage;
  const [routine, setRoutine] = useState<Routine | null>(null),
    [project, setProject] = useState<Project | null>(null),
    [log, setLog] = useState<CompletionLog | null>(null),
    [message, setMessage] = useState<AppMessage>("");
  const [undoLogId, setUndoLogId] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  /** Completes an activity, taps the device, and offers a short undo. */
  const completeActivity = async (
    routineId: string,
    occurrenceId: string | null = null,
  ) => {
    let logId: string | null = null;
    const saved = await mutate((next) => {
      const before = next.logs.length;
      complete(next, routineId, occurrenceId);
      if (next.logs.length > before) logId = next.logs[next.logs.length - 1].id;
    });
    if (!saved || !logId) return;
    void completionFeedback();
    clearTimeout(undoTimer.current);
    setUndoLogId(logId);
    undoTimer.current = setTimeout(() => setUndoLogId(null), 6000);
  };
  const [newMilestoneId, setNewMilestoneId] = useState<string | null>(null);
  const [completionTime, setCompletionTime] = useState("");
  const [milestoneDrafts, setMilestoneDrafts] = useState<ProjectMilestone[]>(
    [],
  );
  const openLog = (item: CompletionLog | null) => {
    setLog(item);
    if (item) {
      const d = new Date(item.completedAt);
      setCompletionTime(
        `${localDate(d)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
      );
    }
  };
  const params = useLocalSearchParams<{ date?: string }>();
  const initialDate =
    params.date &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.date) &&
    !Number.isNaN(new Date(params.date + "T12:00:00").getTime()) &&
    localDate(new Date(params.date + "T12:00:00")) === params.date
      ? params.date
      : localDate();
  const [period, setPeriod] = useState("일"),
    [date, setDate] = useState(initialDate),
    [filter, setFilter] = useState("전체"),
    [archive, setArchive] = useState(false);
  const n = useMemo(() => stats(s, today), [s, today]),
    { items, done, percent } = todayProgress(s, today);
  const title = (id: string) =>
    s.routines.find((r) => r.id === id)?.title ?? tr("coach.archived.routine");
  const change = (patch: Partial<Routine>) =>
    setRoutine((r) => (r ? { ...r, ...patch } : r));
  const create = () =>
    setRoutine({
      ...stamp(),
      title: tr("coach.reading"),
      category: "독서",
      description: null,
      frequencyType: "daily",
      weeklyTarget: 3,
      preferredDays: [1, 3, 5],
      durationMinutes: 20,
      reminderTime: null,
      startDate: today,
      endDate: null,
      isActive: true,
    });
  const [visibleLogs, setVisibleLogs] = useState(50);
  const validDate = true;
  const logs = useMemo(() => {
    const { from, to } = periodRange(date, period as Period);
    return s.logs
      .filter(
        (l) => !l.deletedAt && (filter === "전체" || l.routineId === filter),
      )
      .filter((l) => {
        const day = localDate(new Date(l.completedAt));
        return day >= from && day < to;
      })
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }, [s.logs, date, period, filter]);
  const close = () => {
    setRoutine(null);
    setProject(null);
    setLog(null);
  };
  return {
    tr,
    text,
    locale,
    number,
    localizedDate,
    count,
    hydrated,
    s,
    today,
    ready,
    busy,
    error,
    notice,
    mutate,
    reload,
    clearError,
    c,
    page,
    setPage,
    routine,
    setRoutine,
    project,
    setProject,
    log,
    setLog,
    message,
    setMessage,
    undoLogId,
    setUndoLogId,
    undoTimer,
    completeActivity,
    newMilestoneId,
    setNewMilestoneId,
    completionTime,
    setCompletionTime,
    milestoneDrafts,
    setMilestoneDrafts,
    openLog,
    params,
    initialDate,
    period,
    setPeriod,
    date,
    setDate,
    filter,
    setFilter,
    archive,
    setArchive,
    n,
    items,
    done,
    percent,
    title,
    change,
    create,
    visibleLogs,
    setVisibleLogs,
    validDate,
    logs,
    close,
  };
}
export type CoachScope = ReturnType<typeof useCoachScope>;
const CoachContext = createContext<CoachScope | null>(null);
export const CoachProvider = CoachContext.Provider;
export function useCoach() {
  const scope = useContext(CoachContext);
  if (!scope) throw new Error("useCoach must be used inside CoachProvider");
  return scope;
}
