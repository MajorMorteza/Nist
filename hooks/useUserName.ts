import { getSetting } from "@/hooks/DB/actions/getSetting";
import { setSetting } from "@/hooks/DB/actions/setSetting";
import { useEffect, useState } from "react";

/** Settings-table key for the name the user enters on the welcome screen. */
export const USER_NAME_KEY = "user_name";

let nameCache: string | null = null;
let loadedCache = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((l) => l());

function loadOnce(): Promise<void> {
  if (loadedCache) return Promise.resolve();
  if (!loading) {
    loading = getSetting(USER_NAME_KEY)
      .then((v) => {
        const trimmed = v?.trim();
        nameCache = trimmed ? trimmed : null;
      })
      .catch(() => {
        nameCache = null;
      })
      .finally(() => {
        loadedCache = true;
        loading = null;
        notify();
      });
  }
  return loading;
}

/**
 * The saved user name (null when never entered) plus whether the saved
 * value has been read yet, so the welcome gate does not flash.
 */
export function useUserName(): { name: string | null; loaded: boolean } {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    loadOnce();
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return { name: nameCache, loaded: loadedCache };
}

/** Saves the name locally (same settings table as theme/palette) and
 *  updates every mounted screen immediately. Returns the trimmed name. */
export async function setUserName(raw: string): Promise<string> {
  const trimmed = raw.trim();
  nameCache = trimmed ? trimmed : null;
  loadedCache = true;
  notify();
  // Persist for real: if the write fails (e.g. the database was busy),
  // retry once so the welcome screen does not come back next launch.
  try {
    if (!(await setSetting(USER_NAME_KEY, trimmed))) {
      await setSetting(USER_NAME_KEY, trimmed);
    }
  } catch {}
  return trimmed;
}
