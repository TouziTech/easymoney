import type { BalanceMetrics, CashflowMetrics, IncomeMetrics } from './metrics';

/** 市场类型 */
export type MarketType = 'SH' | 'SZ' | 'BJ';

/** K 线周期类型 */
export type KLinePeriod = 1 | 5 | 15 | 30 | 60 | 101 | 102 | 103;

/** 复权类型 (0: 不复权, 1: 前复权, 2: 后复权) */
export type FQType = 0 | 1 | 2;

/** API 响应基础结构 */
export interface ApiResponse<T = unknown> {
  rc: number;
  rt: number;
  data: T;
}

/** 股票基础信息 */
export interface StockInfo {
  code: string;
  name: string;
  market: MarketType;
  secid: string;
}

/** 分页选项 */
export interface PaginationOptions {
  limit?: number;
  page?: number;
}

/** SDK 配置选项 */
export interface SDKOptions {
  timeout?: number;
  throttleMs?: number;
  enableThrottle?: boolean;
  headers?: Record<string, string>;
}

/** K 线数据结构 */
export interface KLine {
  date: string;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
  amount: number;
  amplitude: number;
  pct: number;
  change: number;
  turnover: number;
}

/** K 线请求选项 */
export interface KLineOptions {
  secid: string;
  klt?: KLinePeriod;
  fqt?: FQType;
  limit?: number;
  startDate?: string;
  endDate?: string;
}

/** K 线 API 原始响应数据 */
export interface KLineApiResponse {
  code: string;
  market: number;
  name: string;
  decimal: number;
  dktotal: number;
  preKPrice: number;
  klines: string[];
}

/** 实时行情数据结构 */
export interface Quote {
  code: string;
  name: string;
  price: number;
  high: number;
  low: number;
  open: number;
  preClose: number;
  volume: number;
  amount: number;
  pct: number;
  change: number;
  turnover: number;
  totalMarketCap: number;
  floatMarketCap: number;
  pe: number;
  pb: number;
  updateTime: number;
}

/** 实时行情请求选项 */
export interface QuoteOptions {
  secid: string;
}

/** 分时线数据结构 */
export interface TrendData {
  datetime: string;
  price: number;
  avgPrice: number;
  volume: number;
  amount: number;
  pct: number;
}

/** 分时线请求选项 */
export interface TrendOptions {
  secid: string;
  ndays?: number;
}

/** 分时线 API 原始响应 */
export interface TrendApiResponse {
  code: string;
  market: number;
  name: string;
  preClose: number;
  trends: string[];
}

/** 分时完整数据 */
export interface TrendResult {
  code: string;
  name: string;
  preClose: number;
  data: TrendData[];
}

/** 股票列表项 */
export interface StockListItem {
  code: string;
  name: string;
  market: number;
  marketType?: string;
  price: number;
  pct: number;
  change: number;
  volume: number;
  amount: number;
  totalMarketCap: number;
  floatMarketCap: number;
  turnover: number;
  industryName?: string;
  areaName?: string;
  industryTags?: string[];
  stockStatus?: number; // 状态：1开盘竞价,2交易中,3盘中休市,4收盘竞价,5已收盘,6停牌,7退市,8暂停上市,9未上市,10未开盘,11盘前,12盘后,13休市,14盘中停牌,15非交易代码,16波动性中断,17盘后交易启动,18盘后集中撮合交易,19盘后固定价格交易
}

export interface StockListResponse {
  total: number;
  list: StockListItem[];
}

/** 股票列表请求选项 */
export interface StockListOptions {
  fs?: string;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  pageSize?: number;
  page?: number;
  withExtra?: boolean;
}

export interface FinancialReportOptions {
  secid: string;
  reportType?: 'income' | 'balance' | 'cashflow';
  limit?: number;
}

export interface IncomeItemsOptions {
  secid: string;
  reportDate?: string;
}

export interface IncomeItem extends Record<string, string | number> {
  secucode: string;
  securityCode: string;
  reportDate: string;
  mainopType: string;
  itemName: string;
  mainBusinessIncome: number;
  mbiRatio: number;
  mainBusinessCost: number;
  mbcRatio: number;
  mainBusinessRpofit: number; // typo
  mbrRatio: number;
  grossRpofitRatio: number; // typo
  rank: number;
}

export interface FinancialReportItem {
  secucode: string;
  securityCode: string;
  securityNameAbbr: string;
  orgCode: string;
  orgType: string;
  reportDate: string;
  reportType: string;
  reportDateName: string;
  securityTypeCode: string;
  noticeDate: string;
  updateDate: string;
  currency: string;
}

export interface BalanceReportItem
  extends FinancialReportItem,
    Record<keyof typeof BalanceMetrics, number> {}

export interface IncomeReportItem
  extends FinancialReportItem,
    Record<keyof typeof IncomeMetrics, number> {}

export interface CashflowReportItem
  extends FinancialReportItem,
    Record<keyof typeof CashflowMetrics, number> {}
