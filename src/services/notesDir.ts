import { isTauri } from "../platform/detection";
import * as tauriNotesDir from "../platform/tauri/notesDir";
import * as browserNotesDir from "../platform/browser/notesDir";

const impl = isTauri() ? tauriNotesDir : browserNotesDir;

export const NotesDirService = {
  getDefaultPath: (): Promise<string> => impl.getDefaultNotesPath(),
  pickDirectory: (): Promise<string | null> => impl.pickNotesDirectory(),
};
