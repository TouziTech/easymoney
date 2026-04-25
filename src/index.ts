/**
 * Eastmoney Data SDK - 合并客户端
 *
 * 包含所有类型定义、配置、工具函数、API 函数和客户端类
 */

import {
  DEFAULT_HEADERS,
  DEFAULT_THROTTLE_MS,
  DEFAULT_TIMEOUT,
  EASTMONEY_BASE,
  SECTOR_CODE,
} from './constants';
import type {
  BalanceReportItem,
  CashflowReportItem,
  FinancialReportItem,
  FinancialReportOptions,
  IncomeItem,
  IncomeItemsOptions,
  IncomeReportItem,
  KLine,
  KLineApiResponse,
  KLineOptions,
  Quote,
  QuoteOptions,
  StockInfo,
  StockListItem,
  StockListOptions,
  StockListResponse,
  TrendApiResponse,
  TrendData,
  TrendOptions,
  TrendResult,
} from './types';

import {
  buildSecid,
  detectMarket,
  parseSecid,
  presentCamelKeys,
  sleep,
} from './utils';

// ==================== HTTP 请求 + 限流 ====================

let lastRequestTime = 0;

/** 限流：确保两次请求之间至少间隔指定时间 */
export async function throttle(
  ms: number = DEFAULT_THROTTLE_MS,
): Promise<void> {
  const gap = ms - (Date.now() - lastRequestTime);
  if (gap > 0) await new Promise<void>(r => setTimeout(r, gap));
  lastRequestTime = Date.now();
}

/** 重置限流计时器 */
export function resetThrottle(): void {
  lastRequestTime = 0;
}

/** 使用 fetch 发起 GET 请求（含超时和重试） */
export async function httpGet<T = unknown>(
  url: string,
  params: Record<string, string | number> = {},
  retries: number = 2,
  retryDelay: number = 500,
): Promise<T> {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  const fullUrl = query ? `${url}?${query}` : url;

  let lastError: Error | undefined;
  for (let i = 0; i <= retries; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);
    try {
      const res = await fetch(fullUrl, {
        headers: DEFAULT_HEADERS,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (error) {
      lastError = error as Error;
      if (i < retries)
        await new Promise(r => setTimeout(r, retryDelay * (i + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

// ==================== 数据解析器 ====================

/** 解析 K 线数据 */
export function parseKLines(klines: string[]): KLine[] {
  if (!klines || !Array.isArray(klines)) return [];
  return klines
    .map(line => {
      const parts = line.split(',');
      if (parts.length < 11) {
        console.warn(`[Eastmoney SDK] Invalid kline data: ${line}`);
        return null;
      }
      const [
        date,
        open,
        close,
        high,
        low,
        volume,
        amount,
        amplitude,
        pct,
        change,
        turnover,
      ] = parts;
      return {
        date,
        open: parseFloat(open) || 0,
        close: parseFloat(close) || 0,
        high: parseFloat(high) || 0,
        low: parseFloat(low) || 0,
        volume: parseFloat(volume) || 0,
        amount: parseFloat(amount) || 0,
        amplitude: parseFloat(amplitude) || 0,
        pct: parseFloat(pct) || 0,
        change: parseFloat(change) || 0,
        turnover: parseFloat(turnover) || 0,
      };
    })
    .filter((item): item is KLine => item !== null);
}

/** 解析实时行情数据 */
export function parseQuote(data: Record<string, unknown>): Quote | null {
  if (!data) return null;
  return {
    code: String(data.f57 || ''),
    name: String(data.f58 || ''),
    price: Number(data.f43) || 0,
    high: Number(data.f44) || 0,
    low: Number(data.f45) || 0,
    open: Number(data.f46) || 0,
    preClose: Number(data.f60) || 0,
    volume: Number(data.f47) || 0,
    amount: Number(data.f48) || 0,
    pct: Number(data.f170) || 0,
    change: Number(data.f169) || 0,
    turnover: Number(data.f168) || 0,
    totalMarketCap: Number(data.f116) || 0,
    floatMarketCap: Number(data.f117) || 0,
    pe: Number(data.f162) || 0,
    pb: Number(data.f167) || 0,
    updateTime: Number(data.f86) || 0,
  };
}

/** 解析分时线数据 */
export function parseTrends(
  trends: string[],
  preClose: number = 0,
): TrendData[] {
  if (!trends || !Array.isArray(trends)) return [];
  return trends
    .map(line => {
      const parts = line.split(',');
      if (parts.length < 7) {
        console.warn(`[Eastmoney SDK] Invalid trend data: ${line}`);
        return null;
      }
      const [datetime, price, avgPrice, , , volume, amount] = parts;
      const priceNum = parseFloat(price) || 0;
      const avgPriceNum = parseFloat(avgPrice) || 0;
      const actualPrice = priceNum > 0 ? priceNum : avgPriceNum;
      return {
        datetime,
        price: actualPrice,
        avgPrice: avgPriceNum,
        volume: parseFloat(volume) || 0,
        amount: parseFloat(amount) || 0,
        pct: preClose ? ((actualPrice - preClose) / preClose) * 100 : 0,
      };
    })
    .filter((item): item is TrendData => item !== null);
}

/** 批量处理数组（分批执行） */
export async function batchProcess<T, R>(
  items: T[],
  batchSize: number,
  handler: (item: T) => Promise<R>,
  delayMs: number = 300,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(handler));
    results.push(...batchResults);
    if (i + batchSize < items.length) {
      await sleep(delayMs);
    }
  }
  return results;
}

/** 格式化 Unix 时间戳为可读字符串 */
export function formatTimestamp(
  timestamp: number,
  format: 'datetime' | 'date' = 'datetime',
): string {
  if (!timestamp || timestamp <= 0) return '';
  const date = new Date(timestamp * 1000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  if (format === 'date') return `${year}-${month}-${day}`;
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/** 将 Unix 时间戳转换为 Date 对象 */
export function timestampToDate(timestamp: number): Date {
  return new Date(timestamp * 1000);
}

// ==================== 财报 API ====================

/** 获取财务报告 */
export async function getFinancialReport<T extends FinancialReportItem>(
  options: FinancialReportOptions,
): Promise<T[]> {
  const { secid, reportType = 'income', limit = 200 } = options;
  const [type, sty] = {
    balance: ['RPT_F10_FINANCE_GBALANCE', 'F10_FINANCE_GBALANCE'],
    income: ['RPT_F10_FINANCE_GINCOME', 'APP_F10_GINCOME'],
    cashflow: ['RPT_F10_FINANCE_GCASHFLOW', 'APP_F10_GCASHFLOW'],
  }[reportType];
  const { market, code } = parseSecid(secid);
  const params = {
    source: 'HSF10',
    client: 'PC',
    p: '1',
    ps: limit,
    st: 'REPORT_DATE',
    sr: '-1',
    filter: `(SECUCODE="${code}.${market}")`,
    type,
    sty,
    _: Date.now(),
  };
  await throttle();
  try {
    const res = await httpGet<{
      result: {
        data: Record<string, string | number>[];
        count: number;
        pages: number;
      };
    }>(EASTMONEY_BASE.FINANCE, params, 2, 500);
    const data = res?.result?.data;
    return data?.length
      ? data.map(d => presentCamelKeys(d) as unknown as T)
      : [];
  } catch (error) {
    console.error(`[Eastmoney SDK] Failed to get report for ${secid}:`, error);
    throw error;
  }
}

export async function getIncomeItems(
  options: IncomeItemsOptions,
): Promise<IncomeItem[]> {
  const { secid, reportDate } = options;
  const { market, code } = parseSecid(secid);
  const params = {
    reportName: 'RPT_F10_FN_MAINOP',
    columns:
      'SECUCODE,SECURITY_CODE,REPORT_DATE,MAINOP_TYPE,ITEM_NAME,MAIN_BUSINESS_INCOME,MBI_RATIO,MAIN_BUSINESS_COST,MBC_RATIO,MAIN_BUSINESS_RPOFIT,MBR_RATIO,GROSS_RPOFIT_RATIO,RANK',
    client: 'PC',
    sortColumns: 'REPORT_DATE,MAINOP_TYPE,RANK',
    source: 'HSF10',
    type: 'APP_F10_GINCOMEITEMS',
    sty: 'APP_F10_GINCOMEITEMS',
    filter: `(SECUCODE="${code}.${market}")${reportDate ? `(REPORT_DATE='${reportDate}')` : ''}`,
    _: Date.now(),
  };
  await throttle();
  try {
    const res = await httpGet<{
      result: { data: IncomeItem[]; count: number; pages: number };
    }>(EASTMONEY_BASE.INCOME, params, 2, 500);
    const data = res?.result?.data;
    return data?.length
      ? data.map(d => presentCamelKeys(d) as unknown as IncomeItem)
      : [];
  } catch (error) {
    console.error(
      `[Eastmoney SDK] Failed to get income items for ${secid} on ${reportDate}:`,
      error,
    );
    throw error;
  }
}

/** 获取资产负债表 */
export async function getBalanceReport(
  options: Omit<FinancialReportOptions, 'reportType'>,
) {
  return await getFinancialReport<BalanceReportItem>({
    ...options,
    reportType: 'balance',
  });
}

/** 获取利润表 */
export async function getIncomeReport(
  options: Omit<FinancialReportOptions, 'reportType'>,
) {
  return await getFinancialReport<IncomeReportItem>({
    ...options,
    reportType: 'income',
  });
}

/** 获取现金流量表 */
export async function getCashFlowReport(
  options: Omit<FinancialReportOptions, 'reportType'>,
) {
  return await getFinancialReport<CashflowReportItem>({
    ...options,
    reportType: 'cashflow',
  });
}

// ==================== K 线 API ====================

/** 获取 K 线数据 */
export async function getKLine(options: KLineOptions): Promise<KLine[]> {
  const {
    secid,
    klt = 101,
    fqt = 1,
    limit = 1000,
    startDate,
    endDate,
  } = options;
  await throttle();
  const params: Record<string, string | number> = {
    secid,
    klt,
    fqt,
    lmt: limit,
    end: endDate || '20500101',
    fields1: 'f1,f2,f3,f4,f5,f6',
    fields2: 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61',
    _: Date.now(),
  };
  if (startDate) params.beg = startDate;
  try {
    const res = await httpGet<{ data: KLineApiResponse }>(
      EASTMONEY_BASE.KLINE,
      params,
      2,
      500,
    );
    const data = res?.data;
    if (!data?.klines) {
      console.warn(`[Eastmoney SDK] No kline data for secid: ${secid}`);
      return [];
    }
    return parseKLines(data.klines);
  } catch (error) {
    console.error(`[Eastmoney SDK] Failed to get kline for ${secid}:`, error);
    throw error;
  }
}

/** 获取日线数据 */
export async function getDailyKLine(
  secid: string,
  limit: number = 1000,
  fqt: 0 | 1 | 2 = 1,
): Promise<KLine[]> {
  return getKLine({ secid, klt: 101, fqt, limit });
}

/** 获取周线数据 */
export async function getWeeklyKLine(
  secid: string,
  limit: number = 500,
  fqt: 0 | 1 | 2 = 1,
): Promise<KLine[]> {
  return getKLine({ secid, klt: 102, fqt, limit });
}

/** 获取月线数据 */
export async function getMonthlyKLine(
  secid: string,
  limit: number = 200,
  fqt: 0 | 1 | 2 = 1,
): Promise<KLine[]> {
  return getKLine({ secid, klt: 103, fqt, limit });
}

/** 获取分钟线数据 */
export async function getMinuteKLine(
  secid: string,
  period: 1 | 5 | 15 | 30 | 60 = 5,
  limit: number = 500,
): Promise<KLine[]> {
  return getKLine({ secid, klt: period, fqt: 0, limit });
}

/** 批量获取多只股票的 K 线数据 */
export async function getBatchKLine(
  secids: string[],
  options: Omit<KLineOptions, 'secid'> = {},
): Promise<Map<string, KLine[]>> {
  const result = new Map<string, KLine[]>();
  for (const secid of secids) {
    try {
      result.set(secid, await getKLine({ secid, ...options }));
    } catch {
      console.error(`[Eastmoney SDK] Failed to get kline for ${secid}`);
      result.set(secid, []);
    }
  }
  return result;
}

// ==================== 实时行情 API ====================

/** 获取实时行情数据 */
export async function getQuote(options: QuoteOptions): Promise<Quote | null> {
  const { secid } = options;
  await throttle();
  const params = {
    secid,
    fields:
      'f43,f44,f45,f46,f47,f48,f57,f58,f60,f86,f116,f117,f162,f167,f168,f169,f170',
    invt: 2,
    fltt: 2,
    _: Date.now(),
  };
  try {
    const res = await httpGet(EASTMONEY_BASE.QUOTE, params, 2, 500);
    const data = (res as Record<string, unknown>)?.data;
    if (!data) {
      console.warn(`[Eastmoney SDK] No quote data for secid: ${secid}`);
      return null;
    }
    return parseQuote(data as Record<string, unknown>);
  } catch (error) {
    console.error(`[Eastmoney SDK] Failed to get quote for ${secid}:`, error);
    throw error;
  }
}

/** 获取实时行情（简化版） */
export async function getQuoteBySecid(secid: string): Promise<Quote | null> {
  return getQuote({ secid });
}

/** 批量获取多只股票的实时行情 */
export async function getBatchQuote(
  secids: string[],
): Promise<Map<string, Quote | null>> {
  const result = new Map<string, Quote | null>();
  for (const secid of secids) {
    try {
      result.set(secid, await getQuote({ secid }));
    } catch {
      console.error(`[Eastmoney SDK] Failed to get quote for ${secid}`);
      result.set(secid, null);
    }
  }
  return result;
}

/** 获取实时行情的核心数据 */
export async function getQuoteCore(secid: string): Promise<{
  price: number;
  high: number;
  low: number;
  open: number;
  volume: number;
  amount: number;
  pct: number;
} | null> {
  await throttle();
  const params = {
    secid,
    fields: 'f43,f44,f45,f46,f47,f48,f170',
    invt: 2,
    fltt: 2,
    _: Date.now(),
  };
  try {
    const res = await httpGet(EASTMONEY_BASE.QUOTE, params);
    const data = (res as Record<string, unknown>)?.data as
      | Record<string, unknown>
      | undefined;
    if (!data) return null;
    return {
      price: Number(data.f43) || 0,
      high: Number(data.f44) || 0,
      low: Number(data.f45) || 0,
      open: Number(data.f46) || 0,
      volume: Number(data.f47) || 0,
      amount: Number(data.f48) || 0,
      pct: Number(data.f170) || 0,
    };
  } catch (error) {
    console.error(
      `[Eastmoney SDK] Failed to get quote core for ${secid}:`,
      error,
    );
    return null;
  }
}

// ==================== 分时线 API ====================

/** 获取分时线数据 */
export async function getTrend(
  options: TrendOptions,
): Promise<TrendResult | null> {
  const { secid, ndays = 1 } = options;
  await throttle();
  const params = {
    secid,
    ndays,
    fields1: 'f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13',
    fields2: 'f51,f52,f53,f54,f55,f56,f57,f58',
    iscr: 0,
    iscca: 0,
    _: Date.now(),
  };
  const apiUrl =
    ndays > 1 ? EASTMONEY_BASE.TRENDS_HISTORY : EASTMONEY_BASE.TRENDS;
  try {
    const res = await httpGet<{ data: TrendApiResponse }>(
      apiUrl,
      params,
      2,
      500,
    );
    const data = res?.data;
    if (!data) {
      console.warn(`[Eastmoney SDK] No trend data for secid: ${secid}`);
      return null;
    }
    const preClose = Number(data.preClose) || 0;
    return {
      code: data.code,
      name: data.name,
      preClose,
      data: parseTrends(data.trends || [], preClose),
    };
  } catch (error) {
    console.error(`[Eastmoney SDK] Failed to get trend for ${secid}:`, error);
    throw error;
  }
}

/** 获取当日分时数据 */
export async function getIntradayTrend(secid: string): Promise<TrendData[]> {
  const result = await getTrend({ secid, ndays: 1 });
  return result?.data || [];
}

/** 获取 5 日分时数据 */
export async function get5DayTrend(secid: string): Promise<TrendData[]> {
  const result = await getTrend({ secid, ndays: 5 });
  return result?.data || [];
}

/** 批量获取多只股票的分时数据 */
export async function getBatchTrend(
  secids: string[],
  ndays: number = 1,
): Promise<Map<string, TrendResult | null>> {
  const result = new Map<string, TrendResult | null>();
  for (const secid of secids) {
    try {
      result.set(secid, await getTrend({ secid, ndays }));
    } catch {
      console.error(`[Eastmoney SDK] Failed to get trend for ${secid}`);
      result.set(secid, null);
    }
  }
  return result;
}

/** 计算分时均价 */
export function calculateAveragePrice(trends: TrendData[]): number {
  if (!trends || trends.length === 0) return 0;
  const totalAmount = trends.reduce((sum, t) => sum + t.amount, 0);
  const totalVolume = trends.reduce((sum, t) => sum + t.volume, 0);
  return totalVolume === 0 ? 0 : totalAmount / totalVolume;
}

/** 获取分时数据的最高/最低价 */
export function getTrendHighLow(trends: TrendData[]): {
  high: number;
  low: number;
} {
  if (!trends || trends.length === 0) return { high: 0, low: 0 };
  let high = trends[0].price;
  let low = trends[0].price;
  for (const t of trends) {
    if (t.price > high) high = t.price;
    if (t.price < low) low = t.price;
  }
  return { high, low };
}

// ==================== 股票列表 API ====================

/** 获取股票列表 */
export async function getStockList(
  options: StockListOptions = {},
): Promise<StockListResponse> {
  const {
    fs = SECTOR_CODE.A_SHARE,
    sortField = 'f12',
    sortOrder = 'desc',
    pageSize = 50,
    page = 1,
    withExtra = false,
  } = options;
  await throttle();
  const params = {
    pn: page,
    pz: pageSize,
    po: sortOrder === 'desc' ? 1 : 0,
    np: 1,
    fltt: 2,
    invt: 2,
    fid: sortField,
    fs,
    fields: `f2,f3,f4,f5,f6,f7,f8,f12,f13,f14,f20,f21${withExtra ? ',f100,f102,f103,f292' : ''}`,
  };
  const list = [];
  try {
    const res = await httpGet(EASTMONEY_BASE.STOCK_LIST, params, 2, 500);
    const data = (res as Record<string, unknown>)?.data as
      | Record<string, unknown>
      | undefined;
    const diff = data?.diff as Record<string, unknown>[] | undefined;
    const total = Number(data?.total) || 0;
    if (!data || !diff) {
      console.warn('[Eastmoney SDK] No stock list data');
    } else {
      const converter = (item: Record<string, unknown>) =>
        ({
          code: String(item.f12 || ''),
          name: String(item.f14 || ''),
          market: Number(item.f13) || 0,
          price: Number(item.f2) || 0,
          pct: Number(item.f3) || 0,
          change: Number(item.f4) || 0,
          volume: Number(item.f5) || 0,
          amount: Number(item.f6) || 0,
          totalMarketCap: Number(item.f20) || 0,
          floatMarketCap: Number(item.f21) || 0,
          turnover: Number(item.f8) || 0,
          ...(withExtra
            ? {
                industryName: String(item.f100) || '',
                areaName: String(item.f102) || '',
                industryTags: String(item.f103 || '')
                  .split(',')
                  .filter(Boolean),
                stockStatus: Number(item.f292) || 0,
              }
            : {}),
        }) as StockListItem;
      list.push(...diff.map(converter));
    }
    return { total, list };
  } catch (error) {
    console.error('[Eastmoney SDK] Failed to get stock list:', error);
    throw error;
  }
}

/** 获取沪深 A 股列表 */
export async function getAShareList(
  pageSize: number = 50,
  page: number = 1,
): Promise<StockListResponse> {
  return getStockList({ fs: SECTOR_CODE.A_SHARE, pageSize, page });
}

/** 获取 ETF 列表 */
export async function getETFList(
  pageSize: number = 50,
  page: number = 1,
): Promise<StockListResponse> {
  return getStockList({ fs: SECTOR_CODE.ETF, pageSize, page });
}

/** 获取创业板列表 */
export async function getChiNextList(
  pageSize: number = 50,
  page: number = 1,
): Promise<StockListResponse> {
  return getStockList({ fs: SECTOR_CODE.CHINEXT, pageSize, page });
}

/** 获取科创板列表 */
export async function getStarList(
  pageSize: number = 50,
  page: number = 1,
): Promise<StockListResponse> {
  return getStockList({ fs: SECTOR_CODE.STAR, pageSize, page });
}

/** 获取涨幅榜 */
export async function getTopGainers(
  limit: number = 20,
  fs: string = SECTOR_CODE.A_SHARE,
): Promise<StockListResponse> {
  return getStockList({
    fs,
    sortField: 'f3',
    sortOrder: 'desc',
    pageSize: limit,
  });
}

/** 获取跌幅榜 */
export async function getTopLosers(
  limit: number = 20,
  fs: string = SECTOR_CODE.A_SHARE,
): Promise<StockListResponse> {
  return getStockList({
    fs,
    sortField: 'f3',
    sortOrder: 'asc',
    pageSize: limit,
  });
}

/** 获取成交额榜 */
export async function getTopVolume(
  limit: number = 20,
  fs: string = SECTOR_CODE.A_SHARE,
): Promise<StockListResponse> {
  return getStockList({
    fs,
    sortField: 'f6',
    sortOrder: 'desc',
    pageSize: limit,
  });
}

/** 获取换手率榜 */
export async function getTopTurnover(
  limit: number = 20,
  fs: string = SECTOR_CODE.A_SHARE,
): Promise<StockListResponse> {
  return getStockList({
    fs,
    sortField: 'f8',
    sortOrder: 'desc',
    pageSize: limit,
  });
}

/** 将股票列表项转换为 StockInfo 格式 */
export function toStockInfo(item: StockListItem): StockInfo {
  return {
    code: item.code,
    name: item.name,
    market: item.market === 1 ? 'SH' : 'SZ',
    secid: `${item.market}.${item.code}`,
  };
}

// ==================== 客户端类 ====================

/**
 * Eastmoney Data SDK 客户端
 *
 * @example
 * ```ts
 * import { EastmoneyClient } from 'eastmoney-data-sdk';
 * const client = new EastmoneyClient();
 * const klines = await client.kline({ secid: '1.600519', limit: 100 });
 * const quote = await client.quote('1.600519');
 * ```
 */
export class EastmoneyClient {
  // 财报 API
  financialReport = getFinancialReport;
  balanceReport = getBalanceReport;
  incomeReport = getIncomeReport;
  cashFlowReport = getCashFlowReport;
  incomeItems = getIncomeItems;
  // K 线 API
  kline = getKLine;
  dailyKline = getDailyKLine;
  weeklyKline = getWeeklyKLine;
  monthlyKline = getMonthlyKLine;
  minuteKline = getMinuteKLine;
  batchKline = getBatchKLine;

  // 实时行情 API
  quote = getQuoteBySecid;
  getQuote = getQuote;
  quoteCore = getQuoteCore;
  batchQuote = getBatchQuote;

  // 分时 API
  trend = getTrend;
  intradayTrend = getIntradayTrend;
  fiveDayTrend = get5DayTrend;
  batchTrend = getBatchTrend;

  // 股票列表 API
  stockList = getStockList;
  aShareList = getAShareList;
  etfList = getETFList;
  chiNextList = getChiNextList;
  starList = getStarList;
  topGainers = getTopGainers;
  topLosers = getTopLosers;
  topVolume = getTopVolume;
  topTurnover = getTopTurnover;

  // 板块代码常量
  SECTOR_CODE = SECTOR_CODE;

  // 工具方法
  utils = {
    buildSecid,
    detectMarket,
    parseSecid,
    toStockInfo,
    calculateAveragePrice,
    getTrendHighLow,
  };

  /** 快捷方法：通过股票代码获取数据（自动识别市场） */
  stock(code: string) {
    const secid = buildSecid(code);
    return {
      daily: (limit: number = 1000) => getDailyKLine(secid, limit),
      weekly: (limit: number = 500) => getWeeklyKLine(secid, limit),
      monthly: (limit: number = 200) => getMonthlyKLine(secid, limit),
      minute: (period: 1 | 5 | 15 | 30 | 60 = 5, limit: number = 500) =>
        getMinuteKLine(secid, period, limit),
      quote: () => getQuoteBySecid(secid),
      trend: () => getIntradayTrend(secid),
      trend5: () => get5DayTrend(secid),
      kline: (options: Omit<KLineOptions, 'secid'> = {}) =>
        getKLine({ secid, ...options }),
    };
  }
}

/** 默认客户端实例 */
export const eastmoney = new EastmoneyClient();
