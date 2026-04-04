import Database from "@tauri-apps/plugin-sql";

import { DESKTOP_DB_URL } from "./constants";

let databasePromise: Promise<Database> | null = null;

export function getDesktopDatabase() {
  if (!databasePromise) {
    databasePromise = Database.load(DESKTOP_DB_URL);
  }

  return databasePromise;
}
