import { create } from "zustand";
import { NotesDirService } from "../services/notesDir";

interface NotesState {
  /** Custom notes root from directory picker; null = use default (Documents/Helm). */
  notesRoot: string | null;
  /** Display path for default (e.g. "~/Documents/Helm"); set on load. */
  defaultPath: string;
  /** Increment to trigger file tree refresh (e.g. after watcher event). */
  refreshTrigger: number;
  setNotesRoot: (path: string | null) => void;
  setDefaultPath: (path: string) => void;
  pickAndSetNotesRoot: () => Promise<void>;
  refreshDefaultPath: () => Promise<void>;
  incrementRefreshTrigger: () => void;
}

export const useNotesStore = create<NotesState>((set) => ({
  notesRoot: null,
  defaultPath: "",
  refreshTrigger: 0,

  setNotesRoot: (path) => set({ notesRoot: path }),

  setDefaultPath: (path) => set({ defaultPath: path }),

  pickAndSetNotesRoot: async () => {
    const picked = await NotesDirService.pickDirectory();
    if (picked != null) set({ notesRoot: picked });
  },

  refreshDefaultPath: async () => {
    const path = await NotesDirService.getDefaultPath();
    set({ defaultPath: path });
  },

  incrementRefreshTrigger: () =>
    set((s) => ({ refreshTrigger: s.refreshTrigger + 1 })),
}));
