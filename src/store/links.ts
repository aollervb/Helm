import { create } from "zustand";
import type { Link, ListLinksSource } from "../services/links";
import * as linksService from "../services/links";

interface LinksState {
  items: Link[];
  loadedOnce: boolean;
  lastListSource: ListLinksSource | null;
  lastListCount: number;
  load: () => Promise<void>;
  add: (url: string, label: string, options?: { icon?: string | null; category?: string }) => Promise<void>;
  update: (id: number, updates: Partial<Pick<Link, "url" | "label" | "icon" | "category" | "sort_order">>) => Promise<void>;
  remove: (id: number) => Promise<void>;
  reorder: (orderedIds: number[]) => Promise<void>;
}

export const useLinksStore = create<LinksState>((set, get) => ({
  items: [],
  loadedOnce: false,
  lastListSource: null,
  lastListCount: 0,

  load: async () => {
    const { items, source } = await linksService.listLinks();
    set({ items, loadedOnce: true, lastListSource: source, lastListCount: items.length });
  },

  add: async (url, label, options) => {
    await linksService.addLink(url, label, options);
    await get().load();
  },

  update: async (id, updates) => {
    await linksService.updateLink(id, updates);
    await get().load();
  },

  remove: async (id) => {
    await linksService.deleteLink(id);
    set((s) => ({ items: s.items.filter((l) => l.id !== id) }));
  },

  reorder: async (orderedIds) => {
    await linksService.reorderLinks(orderedIds);
    await get().load();
  },
}));
