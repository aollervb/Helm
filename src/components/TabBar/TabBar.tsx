import type { PanelId } from "../Sidebar/Sidebar";
import styles from "./TabBar.module.css";

export interface Tab {
  id: string;
  panelId: PanelId;
  label: string;
  dotColor?: string;
}

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string | null;
  onSelectTab: (tabId: string) => void;
  onCloseTab?: (tabId: string) => void;
}

export function TabBar({ tabs, activeTabId, onSelectTab, onCloseTab }: TabBarProps) {
  if (tabs.length === 0) return null;

  return (
    <div className={styles.tabBar}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={activeTabId === tab.id ? styles.tabActive : styles.tab}
          onClick={() => onSelectTab(tab.id)}
        >
          {tab.dotColor != null && (
            <span className={styles.dot} style={{ background: tab.dotColor }} />
          )}
          <span className={styles.tabLabel}>{tab.label}</span>
          {onCloseTab && (
            <span
              className={styles.close}
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(tab.id);
              }}
              role="button"
              tabIndex={0}
              aria-label="Close tab"
            >
              ×
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
