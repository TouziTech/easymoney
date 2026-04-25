// ==================== 全局配置 ====================

/** 东方财富 API 基础地址 */
export const EASTMONEY_BASE = {
  KLINE: 'https://push2his.eastmoney.com/api/qt/stock/kline/get',
  QUOTE: 'https://push2.eastmoney.com/api/qt/stock/get',
  TRENDS: 'https://push2.eastmoney.com/api/qt/stock/trends2/get',
  TRENDS_HISTORY: 'https://push2his.eastmoney.com/api/qt/stock/trends2/get',
  MINUTE: 'https://push2his.eastmoney.com/api/qt/stock/kline/get',
  STOCK_LIST: 'https://push2.eastmoney.com/api/qt/clist/get',
  SECTOR_LIST: 'https://push2.eastmoney.com/api/qt/clist/get',
  FINANCE: 'https://datacenter.eastmoney.com/securities/api/data/get',
  INCOME: 'https://datacenter.eastmoney.com/securities/api/data/v1/get',
} as const;

/** 默认请求头 */
export const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Referer: 'https://quote.eastmoney.com/',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
} as const;

/** 默认请求超时时间（毫秒） */
export const DEFAULT_TIMEOUT = 10_000;

/** 默认限流间隔（毫秒） */
export const DEFAULT_THROTTLE_MS = 300;

/** 市场代码映射 */
export const MARKET_CODE = {
  SH: 1,
  SZ: 0,
  BJ: 0,
} as const;

/** K 线周期类型常量 */
export const KLINE_PERIOD = {
  MIN_1: 1,
  MIN_5: 5,
  MIN_15: 15,
  MIN_30: 30,
  MIN_60: 60,
  DAILY: 101,
  WEEKLY: 102,
  MONTHLY: 103,
} as const;

/** 复权类型常量 */
export const FQ_TYPE = {
  NONE: 0,
  QFQ: 1,
  HFQ: 2,
} as const;

/** 板块代码 */
export const SECTOR_CODE = {
  A_SHARE: 'm:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23',
  SH_A: 'm:1+t:2,m:1+t:23',
  SZ_A: 'm:0+t:6,m:0+t:80',
  CHINEXT: 'm:0+t:80',
  STAR: 'm:1+t:23',
  ETF: 'b:MK0021,b:MK0022,b:MK0023,b:MK0024',
  SH_ETF: 'b:MK0021',
  SZ_ETF: 'b:MK0022',
  BJ: 'm:0+t:81+s:2048',
} as const;

export const FieldMapping = {
  f2: 'price', // 最新价
  f3: 'change_percent', // 涨跌幅(%)
  f4: 'change_amount', // 涨跌额
  f5: 'volume', // 成交量(手)
  f6: 'amount', // 成交额(元)
  f7: 'amplitude_percent', // 振幅(%)
  f8: 'turnover_rate', // 换手率(%)
  f9: 'pe_ttm', // 市盈率(动)
  f10: 'volume_ratio', // 量比
  f12: 'stock_id', // 股票代码，北交所股票代码以43/83/87/92开头
  f13: 'market', // 市场标识（0:深 1:沪 2:京）
  f14: 'stock_name', // 股票名称
  f15: 'high', // 最高价
  f16: 'low', // 最低价
  f17: 'open', // 开盘价
  f18: 'last_close', // 昨收价
  f20: 'total_cap', // 总市值(元)
  f21: 'circulating_cap', // 流通市值(元)
  f23: 'pb', // 市净率
  f100: 'industry_name',
  f102: 'area_name',
  f103: 'industry_tags',
  f292: 'stock_status', // 状态：1开盘竞价,2交易中,3盘中休市,4收盘竞价,5已收盘,6停牌,7退市,8暂停上市,9未上市,10未开盘,11盘前,12盘后,13休市,14盘中停牌,15非交易代码,16波动性中断,17盘后交易启动,18盘后集中撮合交易,19盘后固定价格交易
} as Record<string, string>;
