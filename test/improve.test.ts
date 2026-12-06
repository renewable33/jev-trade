import { expect, test } from "bun:test";
import { applyConfirm, confirmNeeded } from "../src/improve";
import type { ModelDecision } from "../src/model";

const call = (intent: "open" | "close" | "hold"): ModelDecision => ({
  action: intent === "hold" ? "hold" : "sell",
  intent,
  bias: "short",
  leverage: 3,
  probabilities: { buy: 0, sell: 0.2, hold: 0.15, long: 0.3, short: 0.7, open: 0.7, close: 0.15 },
  upIn10: 0.3,
  latencyMs: 0,
  inputTokens: 0,
});

test("losing closes require three agreeing ticks", () => {
  expect(confirmNeeded([0.1])).toBe(1);
  expect(confirmNeeded([-0.1, 0.2])).toBe(1);
  expect(confirmNeeded([-0.06, -0.1, 0.03, -1.98])).toBe(3);
});

test("a losing sleeve holds the first two flips", () => {
  let state = { key: "", n: 0 };
  const first = applyConfirm(call("close"), 3, state);
  state = { key: first.key, n: first.n };
  expect(first.decision.intent).toBe("hold");
  const second = applyConfirm(call("close"), 3, state);
  state = { key: second.key, n: second.n };
  expect(second.decision.intent).toBe("hold");
  const third = applyConfirm(call("close"), 3, state);
  expect(third.decision.intent).toBe("close");
});
