export type Settings = {
  host: string;
  port: string;
  user: string;
  pass: string;
  ms: number;
};

export const DEFAULT_SETTINGS: Settings = {
  host: "df6b1ebb.ala.us-east-1.emqxsl.com",
  port: "8084",
  user: "borgeseaguilar@gmail.com",
  pass: "@Borges-2026",
  ms: 800,
};

export const PRESETS = [200, 500, 800, 1500, 3000] as const;

const KEY = "acionador.settings.v1";

export function clampMs(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return DEFAULT_SETTINGS.ms;
  return Math.max(50, Math.min(15000, Math.round(n)));
}

export function cleanHost(host: string): string {
  return host
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .replace(/\/.*$/, "")
    .trim();
}

export function formatMs(ms: number): string {
  if (ms >= 1000) {
    const seconds = ms / 1000;
    const text = Number.isInteger(seconds)
      ? String(seconds)
      : seconds.toFixed(1).replace(".", ",");
    return `${text} s`;
  }
  return `${ms} ms`;
}

export function presetLabel(ms: number): string {
  if (ms >= 1000) return formatMs(ms).replace(" ", "");
  return String(ms);
}

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_SETTINGS;
    const bag = parsed as Partial<Settings>;
    return {
      host: typeof bag.host === "string" && bag.host.trim() ? bag.host : DEFAULT_SETTINGS.host,
      port: typeof bag.port === "string" && bag.port.trim() ? bag.port : DEFAULT_SETTINGS.port,
      user: typeof bag.user === "string" ? bag.user : DEFAULT_SETTINGS.user,
      pass: typeof bag.pass === "string" ? bag.pass : DEFAULT_SETTINGS.pass,
      ms: clampMs(bag.ms),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(settings));
}
