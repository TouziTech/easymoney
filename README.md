# @touzi-tech/eastmoney

东方财富数据 SDK — K线、行情、分时、财报、股票列表。

## 安装

```bash
npm install @touzi-tech/eastmoney
```

## 使用

### 快捷方式

```ts
import { eastmoney } from '@touzi-tech/eastmoney';

// 获取股票日线
const daily = await eastmoney.stock('600519').daily(30);

// 获取实时行情
const quote = await eastmoney.stock('002415').quote();

// 获取月线
const monthly = await eastmoney.stock('600519').monthly(12);
```

### 客户端实例

```ts
import { EastmoneyClient } from '@touzi-tech/eastmoney';

const client = new EastmoneyClient();

// K线
const klines = await client.kline({ secid: '1.600519', limit: 100 });

// 实时行情
const quote = await client.getQuote({ secid: '0.002415' });

// 分时
const trend = await client.trend({ secid: '0.002415', ndays: 1 });

// 财报
const income = await client.incomeReport({ secid: '0.002415', limit: 5 });

// 股票列表
const list = await client.stockList({ pageSize: 50 });
```

### 独立函数

```ts
import { getKLine, getQuote, SECTOR_CODE, detectMarket } from '@touzi-tech/eastmoney';

const klines = await getKLine({ secid: '1.600519', klt: 101, limit: 100 });
const quote = await getQuote({ secid: '0.002415' });
```

## API

### K线

| 方法 | 说明 |
|------|------|
| `client.kline(options)` | 获取 K 线数据 |
| `client.dailyKline(secid, limit, fqt)` | 获取日线 |
| `client.weeklyKline(secid, limit, fqt)` | 获取周线 |
| `client.monthlyKline(secid, limit, fqt)` | 获取月线 |
| `client.minuteKline(secid, period, limit)` | 获取分钟线 |
| `client.batchKline(secids, options)` | 批量获取 K 线 |

### 行情

| 方法 | 说明 |
|------|------|
| `client.getQuote(options)` | 获取实时行情 |
| `client.quote(secid)` | 获取实时行情（简化版） |
| `client.quoteCore(secid)` | 获取核心行情数据 |
| `client.batchQuote(secids)` | 批量获取行情 |

### 分时

| 方法 | 说明 |
|------|------|
| `client.trend(options)` | 获取分时数据 |
| `client.intradayTrend(secid)` | 获取当日分时 |
| `client.fiveDayTrend(secid)` | 获取 5 日分时 |
| `client.batchTrend(secids, ndays)` | 批量获取分时 |

### 财报

| 方法 | 说明 |
|------|------|
| `client.incomeReport(options)` | 获取利润表 |
| `client.balanceReport(options)` | 获取资产负债表 |
| `client.cashFlowReport(options)` | 获取现金流量表 |
| `client.incomeItems(options)` | 获取营收明细 |

### 股票列表

| 方法 | 说明 |
|------|------|
| `client.stockList(options)` | 获取股票列表 |
| `client.aShareList(pageSize, page)` | 获取沪深 A 股 |
| `client.etfList(pageSize, page)` | 获取 ETF 列表 |
| `client.topGainers(limit, fs)` | 获取涨幅榜 |
| `client.topLosers(limit, fs)` | 获取跌幅榜 |

### 工具

| 方法 | 说明 |
|------|------|
| `detectMarket(code)` | 根据代码检测市场 (SH/SZ/BJ) |
| `buildSecid(code, market?)` | 构建证券 ID |
| `parseSecid(secid)` | 解析证券 ID |

## 证券 ID (secid)

东方财富 API 使用 `市场代码.股票代码` 格式的 secid：

| 市场 | 代码 | 示例 |
|------|------|------|
| 深交所 | 0 | `0.002415` (海康威视) |
| 上交所 | 1 | `1.600519` (贵州茅台) |

使用 `buildSecid()` 可自动判断市场：

```ts
import { buildSecid } from '@touzi-tech/eastmoney';
buildSecid('600519'); // '1.600519'
buildSecid('002415'); // '0.002415'
```

## License

MIT
