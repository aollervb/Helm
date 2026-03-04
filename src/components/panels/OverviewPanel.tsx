import { useEffect, useRef } from "react";
import { QuickLinks } from "../QuickLinks/QuickLinks";
import { useLinksStore } from "../../store/links";
import { isTauri } from "../../platform/detection";
import styles from "./Panel.module.css";

const RETRY_DELAYS_MS = [400, 900, 2000];

export function OverviewPanel() {
  const load = useLinksStore((s) => s.load);
  const items = useLinksStore((s) => s.items);
  const loadedOnce = useLinksStore((s) => s.loadedOnce);
  const retriesScheduled = useRef(false);

  useEffect(() => {
    console.debug("Helm: OverviewPanel opened, loading links");
    load();
  }, [load]);

  useEffect(() => {
    if (!loadedOnce || items.length > 0 || !isTauri() || retriesScheduled.current) return;
    retriesScheduled.current = true;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    RETRY_DELAYS_MS.forEach((delay) => {
      timeouts.push(
        setTimeout(() => {
          console.debug("Helm: OverviewPanel retry load", { delay });
          load();
        }, delay)
      );
    });
    return () => timeouts.forEach((t) => clearTimeout(t));
  }, [loadedOnce, items.length, load]);

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>Overview</h2>
      <QuickLinks />
    </div>
  );
}
