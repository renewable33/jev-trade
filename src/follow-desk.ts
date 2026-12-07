import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ethPositionAmt, sendEthUsdt } from "./binance";
import { syncSteps, type DeskSignal } from "./desk-signal";

const memoryPath = "data/followed-signal.json";
const pollMs = 60_000;
const urls = [
  "https://raw.githubusercontent.com/renewable33/jev-trade/main/data/eth-signal.json",
  "https://api.github.com/repos/renewable33/jev-trade/contents/data/eth-signal.json",
];

function lastId(): string {
  try {
    const raw = JSON.parse(readFileSync(memoryPath, "utf8")) as { id?: string };
    return raw.id ?? "";
  } catch {
    return "";
  }
}

function remember(id: string) {
  mkdirSync("data", { recursive: true });
  writeFileSync(memoryPath, JSON.stringify({ id }));
}

async function remoteSignal(): Promise<DeskSignal | null> {
  let last = "signal unavailable";
  for (const url of urls) {
    const res = await fetch(url, {
      headers: { Accept: "application/vnd.github.raw", "User-Agent": "jev-trade-follow" },
    });
    if (!res.ok) {
      last = `signal http ${res.status}`;
      continue;
    }
    const raw = await res.json() as DeskSignal;
    if (raw.side !== "BUY" && raw.side !== "SELL") return null;
    if (!raw.id) return null;
    return raw;
  }
  throw new Error(last);
}

async function once() {
  const signal = await remoteSignal();
  if (!signal || signal.id === lastId()) return;
  const steps = syncSteps(await ethPositionAmt(), signal);
  for (const step of steps) console.log(await sendEthUsdt(step.side, step.reduce, step.qty));
  remember(signal.id);
}

console.log("follow desk. A new signal closes the open ETH position, then opens the new one. Every 60s. Ctrl+C to stop.");
for (;;) {
  try {
    await once();
  } catch (e) {
    console.error(`follow: ${(e as Error).message}`);
  }
  await new Promise((r) => setTimeout(r, pollMs));
}
