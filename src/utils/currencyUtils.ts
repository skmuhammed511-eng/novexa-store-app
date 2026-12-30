import { useEffect, useState } from 'react';

const FX_STORAGE_KEY = 'novexa_fx_rates_inr';
const FX_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const FX_FETCH_TIMEOUT_MS = 5000;

export type FxSource = 'exchangerate-api' | 'frankfurter' | 'cache' | 'static';

export interface FXCachePayload {
  base: 'INR';
  rates: Record<string, number>;
  lastFetched: number;
  time_next_update_unix?: number;
  source: FxSource;
}

/**
 * Built-in zero-cost static fallback rates (per 1 INR) used only if
 * both keyless public APIs and localStorage cache are unavailable.
 */
export const STATIC_INR_RATES: Record<string, number> = {
  INR: 1,
  USD: 0.0117,
  BDT: 1.4,
  GBP: 0.0092,
  EUR: 0.0108,
  CAD: 0.0163,
  AUD: 0.0182,
  AED: 0.043,
  SAR: 0.0439,
  PKR: 3.26,
  NPR: 1.6,
  LKR: 3.45,
  BTN: 1,
  MVR: 0.18,
  MMK: 24.5,
  AFN: 0.82,
  CNY: 0.085,
  JPY: 1.78,
  SGD: 0.0157,
  MYR: 0.052,
  IDR: 185,
  BRL: 0.068,
  PHP: 0.68,
  TRY: 0.42,
  NGN: 18.2,
  ZAR: 0.21,
  KRW: 16.5,
  CHF: 0.0103,
  HKD: 0.091,
  NZD: 0.0198,
  ALL: 1.07,
  DZD: 1.56,
  ARS: 12.1,
  AMD: 4.55,
  AZN: 0.0199,
  BHD: 0.0044,
  BOB: 0.081,
  BND: 0.0157,
  BGN: 0.0211,
  KHR: 47.4,
  XAF: 7.08,
  CLP: 11.4,
  COP: 50.5,
  CRC: 5.95,
  CZK: 0.275,
  DKK: 0.0805,
  DOP: 0.71,
  EGP: 0.58,
  ETB: 1.47,
  GEL: 0.032,
  GHS: 0.18,
  HUF: 4.45,
  ISK: 1.62,
  IRR: 492,
  IQD: 15.3,
  ILS: 0.043,
  JMD: 1.83,
  JOD: 0.0083,
  KZT: 5.85,
  KES: 1.51,
  KWD: 0.0036,
  KGS: 1.02,
  LAK: 256,
  LBP: 1048,
  MNT: 40,
  MAD: 0.116,
  MXN: 0.238,
  NOK: 0.128,
  OMR: 0.0045,
  PAB: 0.0117,
  PYG: 91,
  PEN: 0.044,
  PLN: 0.047,
  QAR: 0.0426,
  RON: 0.0537,
  RUB: 1.15,
  XOF: 7.08,
  RSD: 1.26,
  SEK: 0.126,
  TWD: 0.38,
  TJS: 0.127,
  TZS: 31,
  THB: 0.4,
  TND: 0.036,
  UGX: 43,
  UAH: 0.485,
  UYU: 0.5,
  UZS: 150,
  VES: 0.62,
  VND: 297,
  YER: 2.93,
};

export function getStoredFxRates(): FXCachePayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(FX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FXCachePayload>;
    if (!parsed || typeof parsed !== 'object' || !parsed.rates) return null;
    return {
      base: 'INR',
      rates: { ...STATIC_INR_RATES, ...parsed.rates, INR: 1 },
      lastFetched: Number(parsed.lastFetched || 0),
      time_next_update_unix: parsed.time_next_update_unix,
      source: parsed.source || 'cache',
    };
  } catch {
    return null;
  }
}

function saveStoredFxRates(payload: FXCachePayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FX_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function isCacheFresh(cached: FXCachePayload | null): boolean {
  if (!cached || !cached.lastFetched) return false;
  return Date.now() - cached.lastFetched < FX_TTL_MS;
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FX_FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Fetches daily INR reference exchange rates using free, keyless CORS endpoints:
 * 1) Cache (max 1 refresh per 24h)
 * 2) Primary: https://open.er-api.com/v6/latest/INR
 * 3) Fallback 1: https://api.frankfurter.dev/v2/rates?base=INR
 * 4) Fallback 2: Stale localStorage cache
 * 5) Fallback 3: Built-in STATIC_INR_RATES
 * Never throws and never triggers offline checks.
 */
export async function fetchDailyInrRates(): Promise<FXCachePayload> {
  const cached = getStoredFxRates();
  if (cached && isCacheFresh(cached)) {
    return cached;
  }

  // Primary: ExchangeRate-API Open Access (free, zero API key, CORS enabled)
  try {
    const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/INR');
    if (res.ok) {
      const data = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
        time_next_update_unix?: number;
      };
      if (data && data.rates && typeof data.rates === 'object' && Object.keys(data.rates).length > 0) {
        const payload: FXCachePayload = {
          base: 'INR',
          rates: { ...STATIC_INR_RATES, ...data.rates, INR: 1 },
          lastFetched: Date.now(),
          time_next_update_unix: data.time_next_update_unix,
          source: 'exchangerate-api',
        };
        saveStoredFxRates(payload);
        return payload;
      }
    }
  } catch {
    // Fall through to Frankfurter v2 fallback silently
  }

  // Fallback 1: Frankfurter v2 (free, zero API key, CORS enabled)
  try {
    const res = await fetchWithTimeout('https://api.frankfurter.dev/v2/rates?base=INR');
    if (res.ok) {
      const data = (await res.json()) as
        | Array<{ base?: string; quote?: string; rate?: number }>
        | { rates?: Record<string, number> };
      const parsedRates: Record<string, number> = { ...STATIC_INR_RATES, INR: 1 };
      let foundAny = false;

      if (Array.isArray(data)) {
        data.forEach((row) => {
          if (row?.quote && typeof row.rate === 'number' && Number.isFinite(row.rate)) {
            parsedRates[row.quote.toUpperCase()] = row.rate;
            foundAny = true;
          }
        });
      } else if (data && typeof data === 'object' && data.rates && typeof data.rates === 'object') {
        Object.entries(data.rates).forEach(([k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) {
            parsedRates[k.toUpperCase()] = v;
            foundAny = true;
          }
        });
      }

      if (foundAny) {
        const payload: FXCachePayload = {
          base: 'INR',
          rates: parsedRates,
          lastFetched: Date.now(),
          source: 'frankfurter',
        };
        saveStoredFxRates(payload);
        return payload;
      }
    }
  } catch {
    // Fall through to cached or static fallback silently
  }

  if (cached) {
    return { ...cached, source: 'cache' };
  }

  return {
    base: 'INR',
    rates: { ...STATIC_INR_RATES },
    lastFetched: Date.now(),
    source: 'static',
  };
}

export function convertFromINR(
  amountINR: number,
  targetCode: string,
  rates: Record<string, number> = STATIC_INR_RATES
): { amount: number; rate: number } {
  const safeINR = Number.isFinite(amountINR) ? amountINR : 0;
  const code = (targetCode || 'INR').trim().toUpperCase();
  if (code === 'INR') return { amount: safeINR, rate: 1 };
  const rate = rates[code] ?? STATIC_INR_RATES[code] ?? STATIC_INR_RATES.USD;
  return { amount: safeINR * rate, rate };
}

export function formatCurrencyAmount(amount: number, currencyCode: string, fallbackSymbol?: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = (currencyCode || 'INR').trim().toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    const sym = fallbackSymbol?.trim() || code;
    return `${sym} ${safeAmount.toFixed(2)}`;
  }
}

export function formatINR(amountINR: number): string {
  return formatCurrencyAmount(amountINR, 'INR', '₹');
}

/**
 * React hook returning the current INR FX rates map (cached 24h in localStorage).
 * Never throws or disrupts offline detection.
 */
export function useDailyInrRates(): FXCachePayload {
  const [payload, setPayload] = useState<FXCachePayload>(() => {
    return (
      getStoredFxRates() || {
        base: 'INR',
        rates: { ...STATIC_INR_RATES },
        lastFetched: 0,
        source: 'static',
      }
    );
  });

  useEffect(() => {
    let cancelled = false;
    void fetchDailyInrRates().then((next) => {
      if (!cancelled) setPayload(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return payload;
}
