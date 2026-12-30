import type { LiveState } from "./types";

const KEY = "skycontrol-live";
const HISTORY = "skycontrol-history";
const PLAN = "skycontrol-plan";
const AUDIO = "skycontrol-audio";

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

export type AudioPrefs = {
  volume: number;
  muted: boolean;
  voiceName: string;
};

export function savePlanPrefs(plan: unknown): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PLAN, JSON.stringify(plan));
}

export function readPlanPrefs<T>(): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PLAN);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveAudioPrefs(prefs: AudioPrefs): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUDIO, JSON.stringify(prefs));
}

export function readAudioPrefs(): AudioPrefs {
  const fallback = { volume: 0.9, muted: false, voiceName: "" };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(AUDIO);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      volume: typeof parsed.volume === "number" ? parsed.volume : fallback.volume,
      muted: Boolean(parsed.muted),
      voiceName: parsed.voiceName || "",
    };
  } catch {
    return fallback;
  }
}

export function readHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(HISTORY) || "[]") as HistoryItem[];
  } catch {
    return [];
  }
}
