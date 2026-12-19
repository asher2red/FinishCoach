import { useState } from "react";
import { useStore } from "../data/context";
import { parseBackup, restoreBackup, serializeBackup } from "../domain/backup";
import { errorMessage, message, type AppMessage } from "../i18n/core";
import { useI18n } from "../i18n/context";
import { pickBackupFile, saveBackupFile } from "../services/backup";
import { Button, Card, T } from "./design";

export function BackupSettings() {
  const { t, text } = useI18n();
  const { state, mutate, busy, ready } = useStore();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<AppMessage>("");
  const run = async (action: () => Promise<AppMessage>) => {
    setFeedback("");
    setPending(true);
    try {
      setFeedback(await action());
    } catch (error) {
      setFeedback(errorMessage(error, "backup.failed"));
    } finally {
      setPending(false);
    }
  };
  const disabled = !ready || busy || pending;
  return (
    <Card>
      <T big>{t("backup.title")}</T>
      <T>{t("backup.description")}</T>
      <Button
        title={t("backup.export")}
        disabled={disabled}
        onPress={() =>
          void run(async () => {
            await saveBackupFile(serializeBackup(state), t("backup.export"));
            return "";
          })
        }
      />
      <Button
        title={t("backup.import")}
        disabled={disabled}
        onPress={() =>
          void run(async () => {
            const contents = await pickBackupFile();
            if (contents === null) return "";
            const backup = parseBackup(contents);
            const saved = await mutate((s) => restoreBackup(s, backup));
            return saved ? message("backup.imported") : "";
          })
        }
      />
      {!!feedback && <T>{text(feedback)}</T>}
    </Card>
  );
}
