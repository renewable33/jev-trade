import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { sendEthUsdt, type BinanceSide } from "./binance";
import type { DeskSignal } from "./desk-signal";

const memoryPath = "data/followed-signal.json";
const pollMs = 60_000;
const url = "https://api.github.com/repos/renewable33/jev-trade/contents/data/eth-signal.json";

function exec(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: 25_000 }, (err, stdout, stderr) => {
      if (err) reject(new Error((stderr || stdout || err.message).slice(0, 180)));
      else resolve(stdout);
    });
  });
}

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
  const text = await exec("curl", ["-fsSL", "-H", "Accept: application/vnd.github.raw", "-H", "Cache-Control: no-cache", url]);
  const raw = JSON.parse(text) as DeskSignal;
  if (raw.side !== "BUY" && raw.side !== "SELL") return null;
  if (!raw.id) return null;
  return raw;
}

async function once() {
  const signal = await remoteSignal();
  if (!signal) return;
  if (signal.id === lastId()) return;
  const side = signal.side as BinanceSide;
  console.log(await sendEthUsdt(side, signal.reduce));
  remember(signal.id);
}

console.log("follow desk ETH signal every 60s. One live order per new signal. Ctrl+C to stop.");
for (;;) {
  try {
    await once();
  } catch (e) {
    console.error(`follow: ${(e as Error).message}`);
  }
  await new Promise((r) => setTimeout(r, pollMs));
}
