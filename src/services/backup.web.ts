import * as DocumentPicker from "expo-document-picker";
import { backupFileName } from "../domain/backup";

/** Downloads the backup as a JSON file. */
export async function saveBackupFile(contents: string, _dialogTitle: string) {
  const url = URL.createObjectURL(
    new Blob([contents], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFileName();
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Returns the picked file's text, or null when the user cancels. */
export async function pickBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ["application/json", ".json"],
    base64: false,
  });
  if (result.canceled) return null;
  const file = result.assets[0].file;
  return file ? file.text() : null;
}
