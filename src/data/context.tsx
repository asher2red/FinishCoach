import {
  LocalizedError,
  message,
  errorMessage,
  type AppMessage,
} from "../i18n/core";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import {
  emptyState,
  localDate,
  nextLocalMidnight,
  State,
} from "../domain/model";
import { generate } from "../domain/engine";
import { repository } from "./storage";
import type { Repository } from "./repository";
import { workspaceOf, Workspace } from "../domain/workspace";
import type { SyncSession } from "../account/sync";
import { OfflineError } from "../account/sync";
import { reconcileNotifications } from "../services/notifications";
export type SyncStatus = "off" | "syncing" | "synced" | "offline" | "error";
const syncDelay = 1500,
  syncInterval = 5 * 60 * 1000;
const clone = (s: State) => JSON.parse(JSON.stringify(s)) as State;
const sameWorkspace = (a: State, b: State) =>
  JSON.stringify(workspaceOf(a)) === JSON.stringify(workspaceOf(b));
interface Store {
  state: State;
  today: string;
  ready: boolean;
  busy: boolean;
  error: AppMessage;
  notice: AppMessage;
  mutate: (
    fn: (s: State) => void,
    options?: { syncNotifications?: boolean },
  ) => Promise<boolean>;
  reload: () => Promise<void>;
  clearError: () => void;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncNow: () => Promise<void>;
}
const Context = createContext<Store>(null!);
export function Provider({
  children,
  backend = repository,
  sync,
}: {
  children: React.ReactNode;
  backend?: Repository;
  sync?: SyncSession;
}) {
  const [state, setState] = useState(emptyState),
    [today, setToday] = useState(() => localDate()),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<AppMessage>(""),
    [notice, setNotice] = useState<AppMessage>(""),
    [syncStatus, setSyncStatus] = useState<SyncStatus>(
      sync ? "syncing" : "off",
    ),
    [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const syncing = useRef<Promise<void> | null>(null),
    syncAgain = useRef(false),
    syncTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scheduleSync = useRef<(delay?: number) => void>(() => {});
  const active = useRef(true);
  const current = useRef(state),
    initialized = useRef(false),
    queue = useRef(Promise.resolve());
  const reconcile = useCallback(async (s: State) => {
    try {
      await reconcileNotifications(s);
      setNotice("");
    } catch (e) {
      console.error(
        "Notification reconciliation failed",
        e instanceof Error ? e.name : "Error",
      );
      setNotice(
        message("errors.your.data.was.saved.but.notifications.could.not.be"),
      );
    }
  }, []);
  const reload = useCallback(() => {
    const run = queue.current.then(async () => {
      if (!active.current) return;
      try {
        const s = (await backend.load()) ?? emptyState();
        if (s.version !== 1)
          throw new LocalizedError("errors.this.data.version.is.not.supported");
        generate(s);
        await backend.commit(s);
        current.current = s;
        initialized.current = true;
        setState(s);
        setReady(true);
        setError("");
        if (active.current) await reconcile(s);
        scheduleSync.current(0);
      } catch (e) {
        console.error(
          "Storage initialization failed",
          e instanceof Error ? e.name : "Error",
        );
        setError(errorMessage(e, "errors.unable.to.open.storage"));
      }
    });
    queue.current = run;
    return run;
  }, [backend, reconcile]);
  const mutate = useCallback(
    (
      fn: (s: State) => void,
      options?: { syncNotifications?: boolean },
    ): Promise<boolean> =>
      new Promise((resolve) => {
        queue.current = queue.current.then(async () => {
          if (!active.current || !initialized.current) {
            resolve(false);
            return;
          }
          setBusy(true);
          try {
            const previous = current.current;
            const next = clone(previous);
            fn(next);
            if (JSON.stringify(next) === JSON.stringify(previous)) {
              setError("");
              resolve(true);
              return;
            }
            await backend.commit(next);
            current.current = next;
            setState(next);
            setError("");
            if (!sameWorkspace(previous, next)) scheduleSync.current();
            if (active.current && options?.syncNotifications !== false)
              await reconcile(next);
            resolve(true);
          } catch (e) {
            console.error(
              "Mutation failed",
              e instanceof Error ? e.name : "Error",
            );
            setError(
              errorMessage(
                e,
                "errors.couldn.t.save.your.changes.please.try.again",
              ),
            );
            resolve(false);
          } finally {
            setBusy(false);
          }
        });
      }),
    [backend, reconcile],
  );
  /** Merges a remote change into the current state without scheduling another upload. */
  const apply = useCallback(
    (change: (s: State) => void) =>
      new Promise<Workspace>((resolve, reject) => {
        queue.current = queue.current.then(async () => {
          try {
            if (!active.current || !initialized.current)
              throw new Error("Workspace not ready");
            const previous = current.current;
            const next = clone(previous);
            change(next);
            generate(next);
            if (JSON.stringify(next) !== JSON.stringify(previous)) {
              await backend.commit(next);
              current.current = next;
              setState(next);
              if (active.current && !sameWorkspace(previous, next))
                await reconcile(next);
            }
            resolve(workspaceOf(next));
          } catch (e) {
            reject(e);
          }
        });
      }),
    [backend, reconcile],
  );
  const syncNow = useCallback((): Promise<void> => {
    if (!sync) return Promise.resolve();
    clearTimeout(syncTimer.current);
    if (syncing.current) {
      syncAgain.current = true;
      return syncing.current;
    }
    const run = (async () => {
      do {
        syncAgain.current = false;
        if (!active.current || !initialized.current) return;
        setSyncStatus("syncing");
        try {
          await sync.run(apply);
          if (!active.current) return;
          setSyncStatus("synced");
          setLastSyncedAt(new Date().toISOString());
        } catch (e) {
          if (!active.current) return;
          const offline = e instanceof OfflineError;
          if (!offline)
            console.error("Sync failed", e instanceof Error ? e.name : "Error");
          setSyncStatus(offline ? "offline" : "error");
          return;
        }
      } while (syncAgain.current);
    })().finally(() => {
      syncing.current = null;
    });
    syncing.current = run;
    return run;
  }, [sync, apply]);
  useEffect(() => {
    scheduleSync.current = (delay = syncDelay) => {
      if (!sync) return;
      clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => void syncNow(), delay);
    };
  }, [sync, syncNow]);
  useEffect(() => {
    if (!sync) return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void syncNow();
    }, syncInterval);
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") void syncNow();
    });
    return () => {
      clearInterval(timer);
      clearTimeout(syncTimer.current);
      sub.remove();
    };
  }, [sync, syncNow]);
  useEffect(() => {
    active.current = true;
    void reload();
    const refresh = () => {
      setToday(localDate());
      void mutate((s) => generate(s));
    };
    let midnightTimer: ReturnType<typeof setTimeout>;
    const refreshAndSchedule = () => {
      refresh();
      scheduleMidnight();
    };
    const scheduleMidnight = () => {
      clearTimeout(midnightTimer);
      const now = new Date();
      midnightTimer = setTimeout(
        refreshAndSchedule,
        nextLocalMidnight(now).getTime() - now.getTime(),
      );
    };
    scheduleMidnight();
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") refreshAndSchedule();
    });
    const timer = setInterval(refreshAndSchedule, 60000);
    return () => {
      active.current = false;
      sub.remove();
      clearInterval(timer);
      clearTimeout(midnightTimer);
    };
  }, [backend, reload, mutate]);
  return (
    <Context.Provider
      value={{
        state,
        today,
        ready,
        busy,
        error,
        notice,
        mutate,
        reload,
        clearError: () => setError(""),
        syncStatus,
        lastSyncedAt,
        syncNow,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useStore = () => useContext(Context);
