import type { LiveState } from "./types";

const KEY = "skycontrol-live";
const HISTORY = "skycontrol-history";

export function saveLive(state: LiveState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("skycontrol-live"));
}

export function clearLive(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("skycontrol-live"));
}

export function readLive(): LiveState | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LiveState;
  } catch {
    return null;
  }
}

export type HistoryItem = {
  id: string;
  at: number;
  flight: string;
  route: string;
  satisfaction: number;
  landing: string;
  summary: string;
};

export function pushHistory(item: HistoryItem): void {
  const prev = readHistory();
  localStorage.setItem(HISTORY, JSON.stringify([item, ...prev].slice(0, 20)));
}

export function readHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(HISTORY) || "[]") as HistoryItem[];
  } catch {
    return [];
  }
}
