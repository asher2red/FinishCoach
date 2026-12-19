import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { LocalizedError } from "../i18n/core";
import { backupFileName } from "../domain/backup";

/** Writes the backup to the cache and opens the share sheet (Files, Drive, mail…). */
export async function saveBackupFile(contents: string, dialogTitle: string) {
  if (!(await Sharing.isAvailableAsync()))
    throw new LocalizedError("backup.shareUnavailable");
  const file = new File(Paths.cache, backupFileName());
  if (file.exists) file.delete();
  file.create();
  file.write(contents);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    UTI: "public.json",
    dialogTitle,
  });
}

/** Returns the picked file's text, or null when the user cancels. */
export async function pickBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // Some Android file providers report JSON as text or octet-stream.
    type: ["application/json", "text/plain", "application/octet-stream"],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  return new File(result.assets[0].uri).text();
}
