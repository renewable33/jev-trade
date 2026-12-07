import { expect, test } from "bun:test";
import { deskSignal, flatSignal, openSignal, syncSteps } from "../src/desk-signal";

test("open short is one sell, and the same open keeps its id", () => {
  const a = deskSignal({ intent: "open", bias: "short", sz: 0, at: 10 });
  const b = openSignal(-0.02, 10);
  expect(a).toEqual({ id: "10-open-SELL", at: 10, intent: "open", bias: "short", side: "SELL", reduce: false });
  expect(b?.id).toBe("10-open-SELL");
});

test("close of a short buys to reduce", () => {
  expect(deskSignal({ intent: "close", bias: "long", sz: -0.02, at: 11 })).toMatchObject({
    side: "BUY", reduce: true, intent: "close",
  });
  expect(deskSignal({ intent: "hold", bias: "long", sz: -0.02 })).toBeNull();
  expect(deskSignal({ intent: "close", bias: "long", sz: 0 })).toBeNull();
});

test("a flat signal only closes", () => {
  expect(syncSteps(-0.015, flatSignal(1))).toEqual([
    { side: "BUY", reduce: true, qty: "0.015" },
  ]);
});

test("a new signal closes the old position before it opens", () => {
  expect(syncSteps(-0.015, { side: "BUY", reduce: false })).toEqual([
    { side: "BUY", reduce: true, qty: "0.015" },
    { side: "BUY", reduce: false, qty: "0.015" },
  ]);
  expect(syncSteps(-0.015, { side: "SELL", reduce: false })).toEqual([
    { side: "BUY", reduce: true, qty: "0.015" },
    { side: "SELL", reduce: false, qty: "0.015" },
  ]);
  expect(syncSteps(0, { side: "SELL", reduce: false })).toEqual([
    { side: "SELL", reduce: false, qty: "0.015" },
  ]);
  expect(syncSteps(-0.03, { side: "BUY", reduce: true })).toEqual([
    { side: "BUY", reduce: true, qty: "0.030" },
  ]);
});

