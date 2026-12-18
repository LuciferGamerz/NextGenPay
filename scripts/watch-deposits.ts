<<<<<<< HEAD
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const { safeDepositErrorMessage, scanEthereumDeposits } = await import("../lib/deposit-scanner");
const intervalMs = 60_000;
let running = false;

async function scan() {
  if (running) return;
  running = true;
  try {
    const result = await scanEthereumDeposits();
    console.log("Ethereum deposit scan finished:", result);
  } catch (error) {
    console.error("Ethereum deposit scan failed:", safeDepositErrorMessage(error));
  } finally {
    running = false;
  }
}

console.log("Ethereum auto-deposit watcher started; scanning once per minute.");
await scan();
setInterval(() => void scan(), intervalMs);
=======
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const { safeDepositErrorMessage } = await import("../lib/deposit-scanner");
const appOrigin = process.env.APP_ORIGIN;
const reconcileSecret = process.env.DEPOSIT_RECONCILE_SECRET;
if (!appOrigin) throw new Error("APP_ORIGIN must be configured before starting the deposit watcher.");
if (!reconcileSecret) throw new Error("DEPOSIT_RECONCILE_SECRET must be configured before starting the deposit watcher.");

const reconcileUrl = new URL("/api/wallet/reconcile", appOrigin);
const intervalMs = 60_000;
let running = false;

async function reconcile() {
  if (running) return;
  running = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(reconcileUrl, {
      method: "POST",
      headers: { authorization: `Bearer ${reconcileSecret}` },
      cache: "no-store",
      signal: controller.signal,
    });
    const body = await response.text();
    if (!response.ok) {
      throw new Error(`Deposit reconciliation returned HTTP ${response.status}: ${body.slice(0, 200)}`);
    }

    console.log("Deposit reconciliation finished:", body);
  } catch (error) {
    console.error("Deposit reconciliation failed:", safeDepositErrorMessage(error));
  } finally {
    clearTimeout(timeout);
    running = false;
  }
}

console.log("Deposit reconciliation watcher started; checking pending deposits once per minute.");
await reconcile();
setInterval(() => void reconcile(), intervalMs);
>>>>>>> b921e59 (Sync NextGenPay updates for Vercel deployment)
