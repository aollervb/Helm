import { open } from "@tauri-apps/plugin-shell";

/**
 * Open a URL in the system default browser.
 */
export async function openUrl(url: string): Promise<void> {
  await open(url);
}
