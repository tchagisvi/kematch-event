import type { PackageId } from "./quote";
import type { z } from "zod";
import type { cakeSchema } from "./quote";

/** Quote draft shared between the cake configurator, the events page and the quote form (browser only). */
export interface QuoteDraft {
  cake?: z.input<typeof cakeSchema>;
  packageId?: PackageId;
}

const KEY = "kematch.quoteDraft";

export function readDraft(): QuoteDraft {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    return typeof raw === "object" && raw !== null ? (raw as QuoteDraft) : {};
  } catch {
    return {};
  }
}

export function writeDraft(patch: Partial<QuoteDraft>): void {
  const next = { ...readDraft(), ...patch };
  for (const k of Object.keys(next) as (keyof QuoteDraft)[]) if (next[k] === undefined) delete next[k];
  window.localStorage.setItem(KEY, JSON.stringify(next));
}

export function clearDraft(): void {
  window.localStorage.removeItem(KEY);
}
