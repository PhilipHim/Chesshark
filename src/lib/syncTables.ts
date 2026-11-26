export const SYNC_TABLES = [
  "games",
  "analyses",
  "explanations",
  "settings",
  "puzzleAttempts",
  "lessons",
  "themeProgress",
] as const;

export type SyncTable = (typeof SYNC_TABLES)[number];
