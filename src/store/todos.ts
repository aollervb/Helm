import { create } from "zustand";
import type { Todo, ListTodosSource } from "../services/todos";
import * as todosService from "../services/todos";

interface TodosState {
  items: Todo[];
  tagFilter: string | null;
  loadedOnce: boolean;
  /** Debug: source of last listTodos() run */
  lastListSource: ListTodosSource | null;
  lastListCount: number;
  load: () => Promise<void>;
  add: (title: string, options?: { tags?: string[]; due_date?: string | null; project?: string | null }) => Promise<void>;
  setCompleted: (id: number, completed: boolean) => Promise<void>;
  remove: (id: number) => Promise<void>;
  updateTags: (id: number, tags: string[]) => Promise<void>;
  setTagFilter: (tag: string | null) => void;
}

export const useTodosStore = create<TodosState>((set, get) => ({
  items: [],
  tagFilter: null,
  loadedOnce: false,
  lastListSource: null,
  lastListCount: 0,

  load: async () => {
    const { items, source } = await todosService.listTodos();
    set({ items, loadedOnce: true, lastListSource: source, lastListCount: items.length });
  },

  add: async (title, options) => {
    await todosService.addTodo(title, options);
    await get().load();
  },

  setCompleted: async (id, completed) => {
    await todosService.setTodoCompleted(id, completed);
    set((s) => ({
      items: s.items.map((t) => (t.id === id ? { ...t, completed: completed ? 1 : 0 } : t)),
    }));
  },

  remove: async (id) => {
    await todosService.deleteTodo(id);
    set((s) => ({ items: s.items.filter((t) => t.id !== id) }));
  },

  updateTags: async (id, tags) => {
    await todosService.updateTodoTags(id, tags);
    set((s) => ({
      items: s.items.map((t) => (t.id === id ? { ...t, tags: JSON.stringify(tags) } : t)),
    }));
  },

  setTagFilter: (tag) => set({ tagFilter: tag }),
}));
