"use client";

import { useEffect, useState } from "react";

export function ServiceAvailability() {
  const [networkStatus, setNetworkStatus] = useState("Checking");

  useEffect(() => {
    let active = true;

    async function loadNetworks() {
      try {
        const response = await fetch("/api/wallet/config", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.networks)) {
          throw new Error("Deposit network status is unavailable.");
        }
        if (!active) return;
        const count = result.networks.length;
        setNetworkStatus(count === 0 ? "Not configured" : `${count} configured`);
      } catch {
        if (active) setNetworkStatus("Status unavailable");
      }
    }

    void loadNetworks();
    return () => {
      active = false;
    };
  }, []);

  const services = [
    {
      name: "Verified email accounts",
      status: "Setup required",
      detail: "Production SMTP and confirmation links still need to be verified.",
      tone: "attention",
    },
    {
      name: "Network-specific deposits",
      status: networkStatus,
      detail: "Configured networks still need production address, token, QR, and RPC checks.",
      tone: "configured",
      live: true,
    },
    {
      name: "Sell requests",
      status: "Manual review",
      detail: "An operator confirms payouts made outside NextGenPay.",
      tone: "manual",
    },
    {
      name: "INR payout",
      status: "Not provided",
      detail: "No bank payout provider or automated transfer is connected.",
      tone: "missing",
    },
  ];

  return (
    <div className="mt-6 space-y-2.5" role="list" aria-label="Launch service checklist">
      {services.map(({ name, status, detail, tone, live }) => (
        <div key={name} role="listitem" className="grid gap-3 rounded-xl border border-line/80 bg-[#101115]/75 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                tone === "manual" ? "bg-[#9aa8bd]" : tone === "missing" ? "bg-[#d7767d]" : "bg-[#dfbd78]"
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#eee9df]">{name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#928b80]">{detail}</p>
            </div>
          </div>
          <span
            className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
              tone === "manual"
                ? "border-[#3e4754] bg-[#1a1e24] text-[#bec9d8]"
                : tone === "missing"
                  ? "border-[#58373b] bg-[#26191c] text-[#e5a0a5]"
                  : "border-[#51452a] bg-[#241f13] text-[#e5c869]"
            }`}
            aria-live={live ? "polite" : undefined}
          >
            {status}
          </span>
        </div>
      ))}
    </div>
  );
}
