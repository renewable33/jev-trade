import { readFileSync } from "node:fs";

export type KronosSide = "long" | "short" | "flat";

export interface KronosView {
  bias: KronosSide;
  last: number;
  pred: number;
  at: number;
}

const MAX_AGE_MS = 45 * 60 * 1000;

export function readKronos(coin = "ETH", path = "data/kronos.json", now = Date.now()): KronosView | null {
  try {
    const raw = JSON.parse(readFileSync(path, "utf8")) as {
      at?: number;
      pairs?: Record<string, Partial<KronosView>>;
    } & Partial<KronosView>;
    const row = raw.pairs ? raw.pairs[coin] : coin === "ETH" ? raw : undefined;
    if (!row) return null;
    if (row.bias !== "long" && row.bias !== "short" && row.bias !== "flat") return null;
    const at = typeof row.at === "number" ? row.at : raw.at;
    if (typeof at !== "number" || now - at > MAX_AGE_MS) return null;
    if (typeof row.last !== "number" || typeof row.pred !== "number") return null;
    return { bias: row.bias, last: row.last, pred: row.pred, at };
  } catch {
    return null;
  }
}

/** Kronos may block a new open that disagrees. A close is left alone. */
export function kronosBlocks(intent: string, bias: string, view: KronosSide | null): boolean {
  return intent === "open" && (view === "long" || view === "short") && bias !== view;
}
