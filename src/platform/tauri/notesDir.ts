import { documentDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";

const NOTES_SUBDIR = "Helm";

export async function getDefaultNotesPath(): Promise<string> {
  const doc = await documentDir();
  return `${doc}/${NOTES_SUBDIR}`;
}

export async function pickNotesDirectory(): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
    title: "Choose notes folder",
  });
  if (Array.isArray(selected)) return selected[0] ?? null;
  return selected ?? null;
}
