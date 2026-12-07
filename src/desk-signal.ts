import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import type { BinanceSide } from "./binance";

const repo = "renewable33/jev-trade";
const remotePath = "data/eth-signal.json";
const qty = "0.015";

export type DeskSignal = {
  id: string;
  at: number;
  intent: "open" | "close";
  bias: "long" | "short";
  side: BinanceSide;
  reduce: boolean;
};

/** The order Termux should send for this desk's ETH change. Null on a hold. */
export function deskSignal(o: {
  intent: "open" | "close" | "hold";
  bias: "long" | "short";
  sz: number;
  at?: number;
}): DeskSignal | null {
  const at = o.at ?? Date.now();
  if (o.intent === "open") {
    const side: BinanceSide = o.bias === "short" ? "SELL" : "BUY";
    return { id: `${at}-open-${side}`, at, intent: "open", bias: o.bias, side, reduce: false };
  }
  if (o.intent !== "close" || !(Math.abs(o.sz) > 1e-12)) return null;
  const side: BinanceSide = o.sz < 0 ? "BUY" : "SELL";
  const bias = o.sz < 0 ? "short" : "long";
  return { id: `${at}-close-${side}`, at, intent: "close", bias, side, reduce: true };
}

/** A flat book. The follower closes Binance and does not open. */
export function flatSignal(at: number): DeskSignal {
  return { id: `${at}-flat`, at, intent: "close", bias: "long", side: "BUY", reduce: true };
}
export function openSignal(sz: number, openedAt: number): DeskSignal | null {
  if (!(Math.abs(sz) > 1e-12)) return null;
  const side: BinanceSide = sz < 0 ? "SELL" : "BUY";
  const bias = sz < 0 ? "short" : "long";
  return { id: `${openedAt}-open-${side}`, at: openedAt, intent: "open", bias, side, reduce: false };
}

/** On a new signal: close whatever is open, then open the signal. A close signal does not reopen. */
export function syncSteps(amt: number, signal: Pick<DeskSignal, "side" | "reduce">): Array<{ side: BinanceSide; reduce: boolean; qty: string }> {
  const have = amt > 1e-8 ? "BUY" : amt < -1e-8 ? "SELL" : null;
  const want = signal.reduce ? null : signal.side;
  const steps: Array<{ side: BinanceSide; reduce: boolean; qty: string }> = [];
  if (have) steps.push({ side: have === "BUY" ? "SELL" : "BUY", reduce: true, qty: Math.abs(amt).toFixed(3) });
  if (want) steps.push({ side: want, reduce: false, qty });
  return steps;
}

function exec(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("gh", args, { timeout: 20_000 }, (err, stdout, stderr) => {
      if (err) reject(new Error((stderr || err.message).slice(0, 180)));
      else resolve(stdout.trim());
    });
  });
}

/** Put one signal file on GitHub. The phone polls it. Never includes a key. */
export async function publishEthSignal(signal: DeskSignal): Promise<void> {
  mkdirSync("data", { recursive: true });
  const body = JSON.stringify(signal);
  writeFileSync(remotePath, body);
  let sha = "";
  try {
    sha = await exec(["api", `repos/${repo}/contents/${remotePath}`, "--jq", ".sha"]);
  } catch {
    sha = "";
  }
  const args = [
    "api", "--method", "PUT", `repos/${repo}/contents/${remotePath}`,
    "-f", `message=ETH signal ${signal.intent} ${signal.side}`,
    "-f", `content=${Buffer.from(body).toString("base64")}`,
    "-f", "branch=main",
  ];
  if (sha) args.push("-f", `sha=${sha}`);
  await exec(args);
  console.log(`eth signal ${signal.intent} ${signal.side}${signal.reduce ? " reduce" : ""} ${signal.id}`);
}
