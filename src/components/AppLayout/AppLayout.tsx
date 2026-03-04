import { useEffect } from "react";
import { Topbar } from "../Topbar/Topbar";
import { Sidebar } from "../Sidebar/Sidebar";
import { TabBar } from "../TabBar/TabBar";
import { OverviewPanel } from "../panels/OverviewPanel";
import { NotesPanel } from "../panels/NotesPanel";
import { FinancePanel } from "../panels/FinancePanel";
import { CalendarPanel } from "../panels/CalendarPanel";
import { NewsPanel } from "../panels/NewsPanel";
import { TodosPanel } from "../panels/TodosPanel";
import { useUIStore } from "../../store/ui";
import { getDb } from "../../services/database";
import type { PanelId } from "../Sidebar/Sidebar";
import styles from "./AppLayout.module.css";

const PANELS: Record<PanelId, React.ComponentType> = {
  overview: OverviewPanel,
  notes: NotesPanel,
  finance: FinancePanel,
  calendar: CalendarPanel,
  news: NewsPanel,
  todos: TodosPanel,
};

export function AppLayout() {
  const { activePanel, tabs, activeTabId, setActivePanel, setActiveTab, closeTab } =
    useUIStore();

  useEffect(() => {
    getDb().then((db) => {
      if (db) console.debug("Helm: DB pre-warmed on app start");
    });
  }, []);

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const panelToShow = activeTab ? activeTab.panelId : activePanel;
  const ActivePanelComponent = PANELS[panelToShow];

  return (
    <div className={styles.layout}>
      <Topbar />
      <div className={styles.body}>
        <Sidebar activePanel={activePanel} onPanelChange={setActivePanel} />
        <div className={styles.main}>
          <TabBar
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={setActiveTab}
            onCloseTab={closeTab}
          />
          <div className={styles.content}>
            {ActivePanelComponent && <ActivePanelComponent />}
          </div>
        </div>
      </div>
    </div>
  );
}
