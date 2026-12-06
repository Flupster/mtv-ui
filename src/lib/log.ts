/**
 * Console logging with a coloured badge per area of the app, e.g. "Sync  Desynced, catching up {desync: 1240}".
 *
 * Levels:
 * - debug: routine, frequent detail (the per-second sync check). Hidden unless DevTools shows "Verbose".
 * - info:  something happened (a stream started, a sync began).
 * - warn:  something went wrong but we coped (autoplay blocked, a zoom limit).
 * - error: something failed.
 *
 * Write messages in sentence case without trailing dots, and pass data as a second argument
 * (an object, so it stays inspectable) rather than building it into the text.
 */

const SCOPES = {
  app: ["MTV", "#e5e7eb"],
  player: ["Player", "#60a5fa"],
  sync: ["Sync", "#34d399"],
  audio: ["Audio", "#fbbf24"],
  auth: ["Auth", "#818cf8"],
  analytics: ["Analytics", "#a78bfa"],
  media: ["Media", "#f472b6"],
  subtitles: ["Subtitles", "#22d3ee"],
  suggestions: ["Suggestions", "#fb923c"],
  zoom: ["Zoom", "#94a3b8"],
} as const;

export type Scope = keyof typeof SCOPES;

export type Logger = Pick<Console, "debug" | "info" | "warn" | "error">;

const badge = (color: string) => `background:${color};color:#0b0f14;font-weight:600;padding:1px 6px;border-radius:4px`;

/**
 * A logger for one area of the app. The methods are the console's own, bound to the badge,
 * so DevTools still links each line to the code that logged it rather than to this file.
 */
export const logger = (scope: Scope): Logger => {
  const [label, color] = SCOPES[scope];
  const prefix = [`%c${label}`, badge(color)] as const;
  return {
    debug: console.debug.bind(console, ...prefix),
    info: console.info.bind(console, ...prefix),
    warn: console.warn.bind(console, ...prefix),
    error: console.error.bind(console, ...prefix),
  };
};
