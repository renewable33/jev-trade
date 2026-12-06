/** Price must already be this far through the range filter before a new open is allowed. */
export const SURE_GAP_BPS = 20;

/**
 * A new open is sure when the range filter already points that way and price
 * is clear of it. Kronos is not part of this decision.
 */
export function sureOpen(opts: {
  bias: "long" | "short";
  mid: number;
  filter: { filter: number; dir: -1 | 0 | 1 } | null;
}): boolean {
  const filt = opts.filter;
  if (!filt || !(opts.mid > 0) || !(filt.filter > 0)) return false;
  const gapBps = ((opts.mid - filt.filter) / filt.filter) * 10_000;
  if (opts.bias === "long") return filt.dir === 1 && gapBps >= SURE_GAP_BPS;
  return filt.dir === -1 && gapBps <= -SURE_GAP_BPS;
}
