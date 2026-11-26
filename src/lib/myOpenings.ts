"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db, setSetting } from "./db";

const KEY = "myOpenings";

/** Slugs of the courses the user marked as their own repertoire. */
export function useMyOpenings(): [string[] | undefined, (slug: string, on: boolean) => void] {
  const list = useLiveQuery(async () => {
    const raw = (await db.settings.get(KEY))?.value;
    return raw ? (JSON.parse(raw) as string[]) : [];
  }, []);
  const toggle = (slug: string, on: boolean) => {
    const next = new Set(list ?? []);
    if (on) next.add(slug);
    else next.delete(slug);
    void setSetting(KEY, JSON.stringify([...next]));
  };
  return [list, toggle];
}
