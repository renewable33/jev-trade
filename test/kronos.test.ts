import { expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { kronosBlocks, readKronos } from "../src/kronos";

test("kronos blocks only an open against its bias", () => {
  expect(kronosBlocks("open", "short", "long")).toBe(true);
  expect(kronosBlocks("open", "long", "long")).toBe(false);
  expect(kronosBlocks("close", "short", "long")).toBe(false);
  expect(kronosBlocks("open", "long", "flat")).toBe(false);
  expect(kronosBlocks("open", "long", null)).toBe(false);
});

test("a fresh forecast file is readable per coin", () => {
  mkdirSync("/tmp/kronos-test", { recursive: true });
  const path = "/tmp/kronos-test/eth.json";
  const now = Date.now();
  writeFileSync(path, JSON.stringify({
    at: now,
    pairs: {
      BTC: { bias: "short", last: 74700, pred: 74400, at: now },
      ETH: { bias: "long", last: 2126, pred: 2140, at: now },
    },
  }));
  expect(readKronos("ETH", path)?.bias).toBe("long");
  expect(readKronos("BTC", path)?.bias).toBe("short");
  expect(readKronos("SOL", path)).toBeNull();
  writeFileSync(path, JSON.stringify({
    pairs: { ETH: { bias: "long", last: 2126, pred: 2140, at: now - 50 * 60 * 1000 } },
  }));
  expect(readKronos("ETH", path)).toBeNull();
});
