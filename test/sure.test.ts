import { expect, test } from "bun:test";
import { sureOpen } from "../src/sure";

const rising = { filter: 100, dir: 1 as const };
const falling = { filter: 100, dir: -1 as const };

test("a sure open is the range filter with price already clear of it", () => {
  expect(sureOpen({ bias: "long", mid: 100.25, filter: rising })).toBe(true);
  expect(sureOpen({ bias: "long", mid: 100.1, filter: rising })).toBe(false);
  expect(sureOpen({ bias: "short", mid: 99.7, filter: falling })).toBe(true);
  expect(sureOpen({ bias: "short", mid: 99.9, filter: falling })).toBe(false);
  expect(sureOpen({ bias: "short", mid: 99.7, filter: rising })).toBe(false);
  expect(sureOpen({ bias: "long", mid: 101, filter: null })).toBe(false);
});
