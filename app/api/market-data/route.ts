import { NextResponse } from "next/server";

export const revalidate = 30;

type BinanceProduct = {
  s: string;
  st: string;
  b: string;
  q: string;
  an: string;
  o: string;
  h: string;
  l: string;
  c: string;
  qv: string;
  tags?: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBinanceProduct(value: unknown): value is BinanceProduct {
  return isRecord(value) &&
    typeof value.s === "string" &&
    typeof value.st === "string" &&
    typeof value.b === "string" &&
    value.q === "USDT" &&
    typeof value.an === "string" &&
    typeof value.o === "string" &&
    typeof value.h === "string" &&
    typeof value.l === "string" &&
    typeof value.c === "string" &&
    typeof value.qv === "string" &&
    (!("tags" in value) ||
      (Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === "string")));
}

export async function GET() {
  try {
    const productResponse = await fetch(
      "https://www.binance.com/bapi/asset/v2/public/asset-service/product/get-products?includeEtf=true",
      { next: { revalidate: 30 } },
    );

    if (!productResponse.ok) {
      throw new Error("A Binance market data request failed.");
    }

    const productPayload: unknown = await productResponse.json();

    if (
      !isRecord(productPayload) ||
      productPayload.code !== "000000" ||
      !Array.isArray(productPayload.data)
    ) {
      throw new Error("Binance returned an unexpected market data response.");
    }

    const products = productPayload.data.filter(isBinanceProduct);
    const nonCryptoAssets = new Set(
      products
        .filter((product) => product.tags?.includes("bStocks") || product.an === "Euro")
        .map((product) => product.b),
    );

    const markets = products
      .filter((product) =>
        product.st === "TRADING" &&
        product.q === "USDT" &&
        product.b !== "USDT" &&
        !nonCryptoAssets.has(product.b),
      )
      .filter((product) => {
        const values = [product.o, product.h, product.l, product.c, product.qv].map(Number);
        return values.every(Number.isFinite) &&
          values[0] > 0 &&
          values[1] > 0 &&
          values[2] > 0 &&
          values[3] > 0 &&
          values[4] >= 0;
      })
      .map((product) => {
        const openPrice = Number(product.o);
        const lastPrice = Number(product.c);
        return {
          symbol: product.s,
          baseAsset: product.b,
          name: product.an,
          lastPrice: product.c,
          priceChangePercent: String(((lastPrice - openPrice) / openPrice) * 100),
          highPrice: product.h,
          lowPrice: product.l,
          quoteVolume: product.qv,
        };
      })

    if (markets.length === 0) {
      throw new Error("Binance returned no active USDT spot markets.");
    }

    return NextResponse.json({ markets });
  } catch (error) {
    console.error("Binance market data lookup failed:", error);
    return NextResponse.json(
      { error: "Market data service is unavailable. Please try again shortly." },
      { status: 503 },
    );
  }
}
