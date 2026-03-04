/**
 * Platform-agnostic shell service (e.g. open URL in browser).
 */
import { isTauri } from "../platform/detection";
import * as tauriShell from "../platform/tauri/shell";
import * as browserShell from "../platform/browser/shell";

const impl = isTauri() ? tauriShell : browserShell;

export const ShellService = {
  openUrl: (url: string): Promise<void> => impl.openUrl(url),
};
