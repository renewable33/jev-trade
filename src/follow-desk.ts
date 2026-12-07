import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ethPositionAmt, sendEthUsdt } from "./binance";
import { syncSteps, type DeskSignal } from "./desk-signal";

const memoryPath = "data/followed-signal.json";
const pollMs = 60_000;
const url = "https://api.github.com/repos/renewable33/jev-trade/contents/data/eth-signal.json";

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
  const res = await fetch(url, {
    headers: { Accept: "application/vnd.github.raw", "Cache-Control": "no-cache" },
  });
  if (!res.ok) throw new Error(`signal http ${res.status}`);
  const raw = await res.json() as DeskSignal;
  if (raw.side !== "BUY" && raw.side !== "SELL") return null;
  if (!raw.id) return null;
  return raw;
}

async function once() {
  const signal = await remoteSignal();
  if (!signal) return;
  const steps = syncSteps(await ethPositionAmt(), signal);
  if (!steps.length) {
    remember(signal.id);
    return;
  }
  for (const step of steps) console.log(await sendEthUsdt(step.side, step.reduce, step.qty));
  remember(signal.id);
}

console.log("follow desk. Close ETH if it does not match, then open the signal. Every 60s. Ctrl+C to stop.");
for (;;) {
  try {
    await once();
  } catch (e) {
    console.error(`follow: ${(e as Error).message}`);
  }
  await new Promise((r) => setTimeout(r, pollMs));
}
