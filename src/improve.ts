import type { ModelDecision } from "./model";

/** Ticks the same open/close must repeat before it is allowed. No model tokens. */
export function confirmNeeded(closedPnls: number[]): number {
  const last = closedPnls.filter((n) => Number.isFinite(n)).slice(-4);
  if (last.length < 2) return 1;
  return last.reduce((sum, n) => sum + n, 0) < 0 ? 3 : 1;
}

/** Hold a flip until it has agreed `need` times. A hold, or a one-tick rule, passes through. */
export function applyConfirm(
  decision: ModelDecision,
  need: number,
  state: { key: string; n: number },
): { decision: ModelDecision; key: string; n: number } {
  if (decision.intent === "hold" || need <= 1) return { decision, key: "", n: 0 };
  const key = `${decision.intent}:${decision.bias}`;
  const n = state.key === key ? state.n + 1 : 1;
  if (n >= need) return { decision, key, n };
  return { decision: { ...decision, intent: "hold", action: "hold" }, key, n };
}
