import { create } from "zustand";
import type { PanelId } from "../components/Sidebar/Sidebar";
import type { Tab } from "../components/TabBar/TabBar";

interface UIState {
  activePanel: PanelId;
  tabs: Tab[];
  activeTabId: string | null;
  setActivePanel: (panel: PanelId) => void;
  openTab: (tab: Tab) => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activePanel: "overview",
  tabs: [],
  activeTabId: null,

  setActivePanel: (panel) =>
    set({ activePanel: panel, activeTabId: null }),

  openTab: (tab) =>
    set((state) => {
      const exists = state.tabs.some((t) => t.id === tab.id);
      const tabs = exists ? state.tabs : [...state.tabs, tab];
      return { tabs, activeTabId: tab.id };
    }),

  closeTab: (tabId) =>
    set((state) => {
      const tabs = state.tabs.filter((t) => t.id !== tabId);
      const activeTabId =
        state.activeTabId === tabId
          ? tabs.length > 0
            ? tabs[tabs.length - 1].id
            : null
          : state.activeTabId;
      return { tabs, activeTabId };
    }),

  setActiveTab: (tabId) => set({ activeTabId: tabId }),
}));
