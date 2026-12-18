"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Activity, ArrowDown, ArrowUp, RefreshCw, Search, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";

type MarketTicker = {
  symbol: string;
  baseAsset: string;
  name: string;
  lastPrice: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  quoteVolume: string;
};

type MarketTab = "all" | "gainers" | "losers" | "volume";
type SortKey = "symbol" | "lastPrice" | "priceChangePercent" | "highPrice" | "lowPrice" | "quoteVolume";
type SortDirection = "asc" | "desc";
const pageSize = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMarketTicker(value: unknown): value is MarketTicker {
  return isRecord(value) &&
    typeof value.symbol === "string" &&
    typeof value.baseAsset === "string" &&
    typeof value.name === "string" &&
    typeof value.lastPrice === "string" &&
    typeof value.priceChangePercent === "string" &&
    typeof value.highPrice === "string" &&
    typeof value.lowPrice === "string" &&
    typeof value.quoteVolume === "string";
}

const marketTabs: { id: MarketTab; label: string }[] = [
  { id: "all", label: "All markets" },
  { id: "gainers", label: "Top gainers" },
  { id: "losers", label: "Top losers" },
  { id: "volume", label: "Most traded" },
];

function getAsset(ticker: MarketTicker) {
  return { symbol: ticker.baseAsset, name: ticker.name };
}

function formatPrice(value: string) {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) return "—";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 1 ? 8 : 2,
  }).format(price);
}

function formatVolume(value: string) {
  const volume = Number(value);
  if (!Number.isFinite(volume) || volume <= 0) return "—";
  const amount = volume >= 1_000_000_000
    ? `${(volume / 1_000_000_000).toFixed(2)}B`
    : volume >= 1_000_000
      ? `${(volume / 1_000_000).toFixed(2)}M`
      : volume >= 1_000
        ? `${(volume / 1_000).toFixed(2)}K`
        : volume.toFixed(2);
  return `${amount} USDT`;
}

function formatChange(value: string) {
  const change = Number(value);
  if (!Number.isFinite(change)) return "—";
  return `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;
}

function changeValue(ticker: MarketTicker) {
  const value = Number(ticker.priceChangePercent);
  return Number.isFinite(value) ? value : 0;
}

function CoinLogo({ symbol, name }: { symbol: string; name: string }) {
  const [unavailable, setUnavailable] = useState(false);
  const src = `https://bin.bnbstatic.com/static/assets/logos/${encodeURIComponent(symbol)}.png`;

  return (
    <span className="coin-logo-3d" title={`${name} official Binance logo`}>
      {unavailable ? (
        <span className="px-0.5 text-center text-[8px] font-bold text-[#dfbd78]" role="img" aria-label={`${name} logo unavailable`}>
          {symbol.slice(0, 4)}
        </span>
      ) : (
        <Image
          src={src}
          alt={`${name} logo`}
          width={27}
          height={27}
          sizes="27px"
          onError={() => setUnavailable(true)}
        />
      )}
    </span>
  );
}

function MarketAsset({ ticker, compact = false }: { ticker: MarketTicker; compact?: boolean }) {
  const asset = getAsset(ticker);
  const change = changeValue(ticker);

  return (
    <div className="flex min-w-0 items-center gap-3">
      <CoinLogo symbol={asset.symbol} name={asset.name} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{asset.symbol}<span className="ml-1 text-[10px] font-medium text-[#817c73]">/ USDT</span></span>
        {!compact && <span className="mt-0.5 block truncate text-xs text-[#817c73]">{asset.name}</span>}
        {compact && <span className="mt-0.5 block text-xs text-[#a39b8e]">{formatPrice(ticker.lastPrice)} USDT</span>}
      </span>
      {compact && (
        <span className={`ml-auto shrink-0 text-xs font-semibold ${change >= 0 ? "text-[#48b887]" : "text-[#ef707d]"}`}>
          {formatChange(ticker.priceChangePercent)}
        </span>
      )}
    </div>
  );
}

function SpotlightCard({
  title,
  description,
  tickers,
  icon,
  loading,
  emptyText,
}: {
  title: string;
  description: string;
  tickers: MarketTicker[];
  icon: "volume" | "gainers" | "losers";
  loading: boolean;
  emptyText: string;
}) {
  const Icon = icon === "volume" ? Activity : icon === "gainers" ? TrendingUp : TrendingDown;

  return (
    <article className="min-w-0 rounded-2xl border border-line bg-[#111316] p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-[11px] text-[#817c73]">{description}</p>
        </div>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#dfbd781f] bg-[#dfbd780a] text-[#c8aa68]">
          <Icon size={15} aria-hidden="true" />
        </span>
      </div>
      {tickers.length > 0 ? (
        <ul className="space-y-3">
          {tickers.map((ticker) => (
            <li key={ticker.symbol}>
              <MarketAsset ticker={ticker} compact />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-2 text-xs text-[#817c73]">{loading ? "Loading market data…" : emptyText}</p>
      )}
    </article>
  );
}

export function CryptoMarketOverview() {
  const [tickers, setTickers] = useState<MarketTicker[]>([]);
  const [activeTab, setActiveTab] = useState<MarketTab>("all");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("quoteVolume");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadMarkets() {
      try {
        const response = await fetch("/api/market-data", {
          cache: "no-store",
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message = isRecord(result) && typeof result.error === "string"
            ? result.error
            : `Market data request failed (${response.status}).`;
          throw new Error(message);
        }

        if (!isRecord(result) || !Array.isArray(result.markets)) {
          throw new Error("The market data provider returned an unexpected response.");
        }

        const validTickers = result.markets.filter(isMarketTicker);
        if (validTickers.length === 0) {
          throw new Error("No market data is available right now.");
        }

        if (active) {
          setTickers(validTickers);
          setUpdatedAt(new Date());
          setError("");
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load market data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    setLoading(tickers.length === 0);
    void loadMarkets();
    const intervalId = window.setInterval(() => void loadMarkets(), 60_000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refreshKey]);

  const spotlights = useMemo(() => ({
    volume: [...tickers].sort((a, b) => Number(b.quoteVolume) - Number(a.quoteVolume)).slice(0, 3),
    gainers: tickers.filter((ticker) => changeValue(ticker) > 0).sort((a, b) => changeValue(b) - changeValue(a)).slice(0, 3),
    losers: tickers.filter((ticker) => changeValue(ticker) < 0).sort((a, b) => changeValue(a) - changeValue(b)).slice(0, 3),
  }), [tickers]);

  const visibleTickers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const filtered = tickers.filter((ticker) => {
      const { symbol, name } = getAsset(ticker);
      const matchesSearch = !normalizedSearch || symbol.toLowerCase().includes(normalizedSearch) || name.toLowerCase().includes(normalizedSearch);
      const change = changeValue(ticker);
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "gainers" && change > 0) ||
        (activeTab === "losers" && change < 0) ||
        activeTab === "volume";
      return matchesSearch && matchesTab;
    });

    return filtered.sort((a, b) => {
      const left = sortKey === "symbol" ? getAsset(a).symbol : Number(a[sortKey]);
      const right = sortKey === "symbol" ? getAsset(b).symbol : Number(b[sortKey]);
      const comparison = typeof left === "string" && typeof right === "string"
        ? left.localeCompare(right)
        : Number(left) - Number(right);
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [activeTab, search, sortDirection, sortKey, tickers]);
  const totalPages = Math.max(1, Math.ceil(visibleTickers.length / pageSize));
  const pageTickers = visibleTickers.slice((page - 1) * pageSize, page * pageSize);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
      return;
    }
    setSortKey(key);
    setSortDirection(key === "symbol" ? "asc" : "desc");
  }

  function selectMarketTab(tab: MarketTab) {
    setActiveTab(tab);
    setPage(1);
    setSortKey(tab === "all" || tab === "volume" ? "quoteVolume" : "priceChangePercent");
    setSortDirection(tab === "losers" ? "asc" : "desc");
  }

  function sortButton(label: string, key: SortKey, align: "left" | "right" = "right") {
    const selected = sortKey === key;
    return (
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className={`inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#f4f0e8] ${align === "left" ? "" : "justify-end"}`}
        aria-label={`Sort by ${label}${selected ? `, ${sortDirection === "asc" ? "ascending" : "descending"}` : ""}`}
      >
        {label}
        <span className="text-[#817c73]" aria-hidden="true">
          {selected ? sortDirection === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <ArrowDown size={12} />}
        </span>
      </button>
    );
  }

  return (
    <section className="mt-14" aria-labelledby="crypto-markets-heading">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow mb-2 inline-flex items-center gap-2"><Activity size={13} aria-hidden="true" /> Market overview</p>
          <h2 id="crypto-markets-heading" className="text-3xl font-semibold tracking-[-.035em] sm:text-[38px]">
            Cryptocurrency markets
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#a39b8e]">
            Browse active Binance spot crypto assets quoted in USDT, with live prices and 24-hour activity, excluding tokenized stocks and fiat currencies.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-[#111316] px-3 py-2 text-xs text-[#a39b8e]" aria-live="polite">
          <span className={`h-1.5 w-1.5 rounded-full ${error ? "bg-[#ef707d]" : "bg-[#48b887]"}`} aria-hidden="true" />
          {loading && tickers.length === 0 ? "Connecting to markets…" : error ? "Market data delayed" : "Live market data"}
        </div>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SpotlightCard title="Top by volume" description="Most traded in the last 24 hours" tickers={spotlights.volume} icon="volume" loading={loading && tickers.length === 0} emptyText="Market data is currently unavailable." />
        <SpotlightCard title="Top gainers" description="Largest positive 24-hour moves" tickers={spotlights.gainers} icon="gainers" loading={loading && tickers.length === 0} emptyText="No positive movers in this snapshot." />
        <SpotlightCard title="Top losers" description="Largest negative 24-hour moves" tickers={spotlights.losers} icon="losers" loading={loading && tickers.length === 0} emptyText="No negative movers in this snapshot." />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-[#111316] shadow-[0_24px_64px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col gap-4 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex max-w-full gap-1 overflow-x-auto" role="group" aria-label="Filter markets">
            {marketTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => selectMarketTab(tab.id)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#dfbd7815] text-[#f1d7a0]"
                    : "text-[#928b80] hover:bg-white/[0.04] hover:text-[#f4f0e8]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <label className="relative block w-full sm:max-w-[240px]">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#817c73]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder="Search coin"
              aria-label="Search markets by coin name or symbol"
              className="field !rounded-lg !py-2.5 !pl-9 !pr-3 text-xs"
            />
          </label>
        </div>

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#ef707d]/[0.06] px-4 py-3 sm:px-5" role="status">
            <p className="text-xs text-[#e2a2a7]">{error} Prices may be out of date.</p>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#f1d7a0] hover:text-white"
            >
              <RefreshCw size={13} aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        <div className="table-scroll">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-line bg-white/[0.015] text-[10px] uppercase tracking-[.08em] text-[#817c73]">
              <tr>
                <th scope="col" aria-sort={sortKey === "symbol" ? sortDirection === "asc" ? "ascending" : "descending" : "none"} className="px-5 py-3.5">{sortButton("Asset", "symbol", "left")}</th>
                <th scope="col" aria-sort={sortKey === "lastPrice" ? sortDirection === "asc" ? "ascending" : "descending" : "none"} className="px-4 py-3.5 text-right">{sortButton("Price", "lastPrice")}</th>
                <th scope="col" aria-sort={sortKey === "priceChangePercent" ? sortDirection === "asc" ? "ascending" : "descending" : "none"} className="px-4 py-3.5 text-right">{sortButton("24h change", "priceChangePercent")}</th>
                <th scope="col" aria-sort={sortKey === "highPrice" ? sortDirection === "asc" ? "ascending" : "descending" : "none"} className="px-4 py-3.5 text-right">{sortButton("24h high", "highPrice")}</th>
                <th scope="col" aria-sort={sortKey === "lowPrice" ? sortDirection === "asc" ? "ascending" : "descending" : "none"} className="px-4 py-3.5 text-right">{sortButton("24h low", "lowPrice")}</th>
                <th scope="col" aria-sort={sortKey === "quoteVolume" ? sortDirection === "asc" ? "ascending" : "descending" : "none"} className="px-5 py-3.5 text-right">{sortButton("24h volume", "quoteVolume")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {pageTickers.map((ticker) => {
                const change = changeValue(ticker);
                return (
                  <tr key={ticker.symbol} className="transition-colors hover:bg-white/[0.025]">
                    <td className="px-5 py-3.5"><MarketAsset ticker={ticker} /></td>
                    <td className="px-4 py-3.5 text-right font-medium tabular-nums">{formatPrice(ticker.lastPrice)} <span className="text-[#817c73]">USDT</span></td>
                    <td className={`px-4 py-3.5 text-right font-semibold tabular-nums ${change >= 0 ? "text-[#48b887]" : "text-[#ef707d]"}`}>{formatChange(ticker.priceChangePercent)}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-[#c0b8aa]">{formatPrice(ticker.highPrice)}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-[#c0b8aa]">{formatPrice(ticker.lowPrice)}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-[#c0b8aa]">{formatVolume(ticker.quoteVolume)}</td>
                  </tr>
                );
              })}
              {visibleTickers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-[#928b80]">
                    {loading ? "Loading market data…" : search ? `No markets found for “${search}”.` : "No markets match this filter right now."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3.5 sm:px-5">
          <p className="text-[11px] text-[#817c73]">
            {visibleTickers.length === 0
              ? "No markets to show"
              : `Showing ${((page - 1) * pageSize + 1).toLocaleString()}–${Math.min(page * pageSize, visibleTickers.length).toLocaleString()} of ${visibleTickers.length.toLocaleString()} coins`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-[#c0b8aa] transition-colors hover:bg-white/[0.04] disabled:opacity-40"
            >
              Previous
            </button>
            <span className="min-w-[76px] text-center text-[11px] text-[#928b80]" aria-live="polite">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-[#c0b8aa] transition-colors hover:bg-white/[0.04] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white/[0.015] px-4 py-3.5 sm:px-5">
          <p className="text-[11px] text-[#817c73]">
            Data by <a href="https://www.binance.com/en-IN/markets/overview" target="_blank" rel="noopener noreferrer" className="font-medium text-[#c8aa68] hover:underline">Binance</a> · {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()}` : "Updates every minute"}
          </p>
          <p className="flex items-center gap-2 text-[10px] leading-5 text-[#928b80]">
            <ShieldCheck size={13} className="shrink-0 text-[#c8aa68]" aria-hidden="true" />
            Indicative market data only—not NextGenPay trading or deposit quotes.
          </p>
        </div>
      </div>
    </section>
  );
}
