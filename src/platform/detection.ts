import { isTauri as tauriCheck } from "@tauri-apps/api/core";

/**
 * True when running inside the Tauri desktop shell (macOS, Windows, Linux).
 * False when running in browser (e.g. Vite dev server or future Capacitor web).
 */
export function isTauri(): boolean {
  return tauriCheck();
}
