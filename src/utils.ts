import { MARKET_CODE } from './constants';
import type { MarketType } from './types';

/** 格式化数字（保留指定小数位） */
export function formatNumber(num: number, decimals: number = 2): number {
  return Number(num.toFixed(decimals));
}

/** 格式化大数字（转换为万/亿单位） */
export function formatLargeNumber(num: number): string {
  if (num >= 100000000) return `${(num / 100000000).toFixed(2)}亿`;
  if (num >= 10000) return `${(num / 10000).toFixed(2)}万`;
  return num.toFixed(2);
}

/** 大写Key转为小写 */
export function presentCamelKeys(
  record: Record<string, unknown>,
): Record<string, unknown> {
  const newRecord: Record<string, unknown> = {};
  const camelCase = (str: string) =>
    str.toLowerCase().replace(/_([a-z0-9])/g, (_, char) => char.toUpperCase());
  for (const key in record) {
    if (record[key] !== null) {
      newRecord[camelCase(key)] = record[key];
    }
  }
  return newRecord;
}

// ==================== 辅助工具函数 ====================

/** 根据股票代码自动判断市场 */
export function detectMarket(code: string): MarketType {
  if (!code || code.length < 5) {
    throw new Error(`Invalid stock code: ${code}`);
  }

  const prefix3 = code.slice(0, 3);
  const prefix2 = code.slice(0, 2);
  const firstDigit = code.charAt(0);

  // 北交所
  if (firstDigit === '8' || prefix2 === '43') return 'BJ';

  // 上海证券交易所 - 股票
  if (['600', '601', '603', '605', '688', '900'].includes(prefix3)) return 'SH';

  // 上海证券交易所 - ETF/LOF
  if (
    [
      '510',
      '511',
      '512',
      '513',
      '515',
      '516',
      '518',
      '588',
      '589',
      '501',
    ].includes(prefix3)
  )
    return 'SH';

  // 深圳证券交易所 - 股票
  if (['000', '001', '002', '300', '200'].includes(prefix3)) return 'SZ';

  // 深圳证券交易所 - ETF/LOF
  if (['159', '160', '161', '162'].includes(prefix3)) return 'SZ';

  return 'SZ';
}

/** 构建 secid（证券 ID） */
export function buildSecid(code: string, market?: MarketType): string {
  const detectedMarket = market || detectMarket(code);
  const marketCode = MARKET_CODE[detectedMarket];
  return `${marketCode}.${code}`;
}

/** 解析 secid 提取信息 */
export function parseSecid(secid: string): {
  market: MarketType;
  code: string;
} {
  const [marketCode, code] = secid.split('.');
  let market: MarketType = 'SZ';
  if (marketCode === '1') {
    market = 'SH';
  } else if (marketCode === '0') {
    market = detectMarket(code);
  }
  return { market, code };
}

/** 格式化日期为 YYYYMMDD 格式 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

/** 获取 N 天前的日期 */
export function getDaysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

/** 判断是否为交易日（简单判断，仅排除周末） */
export function isTradingDay(date: Date = new Date()): boolean {
  const day = date.getDay();
  return day !== 0 && day !== 6;
}

/** 判断当前是否为交易时间 */
export function isTradingTime(): boolean {
  const now = new Date();
  if (!isTradingDay(now)) return false;
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const time = hours * 100 + minutes;
  return (time >= 930 && time <= 1130) || (time >= 1300 && time <= 1500);
}

/** 延迟函数 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
