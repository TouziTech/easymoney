import { describe, expect, test } from 'bun:test';
import { eastmoney as client } from '..';

const SECID = '0.002415'; // SZ002415 海康威视

describe('EastmoneyClient - 财报 API', () => {
  test('finance: 获取利润表', async () => {
    const result = await client.incomeReport({
      secid: SECID,
      limit: 5,
    });
    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(result.length).toBeGreaterThan(0);
    const item = result[0];
    expect(item).toHaveProperty('securityCode');
    expect(item).toHaveProperty('reportDate');
    expect(item.operateIncome).toBeGreaterThan(0);
    expect(item.operateCost).toBeGreaterThan(0);
  });

  test('finance: 获取现金流量表', async () => {
    const result = await client.cashFlowReport({
      secid: SECID,
      limit: 5,
    });
    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(result.length).toBeGreaterThan(0);
    const item = result[0];
    expect(item).toHaveProperty('securityCode');
    expect(item).toHaveProperty('reportDate');
    expect(item.salesServices).toBeGreaterThan(0);
    expect(item.buyServices).toBeGreaterThan(0);
  });

  test('finance: 获取资产负债表', async () => {
    const result = await client.balanceReport({
      secid: SECID,
      limit: 5,
    });
    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(result.length).toBeGreaterThan(0);
    const item = result[0];
    expect(item).toHaveProperty('securityCode');
    expect(item).toHaveProperty('reportDate');
    expect(item.monetaryfunds).toBeGreaterThan(0);
    expect(item.shortLoan).toBeGreaterThan(0);
  });

  test('incomeItems: 获取财报明细数据', async () => {
    const result = await client.incomeItems({
      secid: SECID,
      reportDate: '2023-12-31',
    });
    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeGreaterThan(0);
    const item = result[0];

    expect(item).toHaveProperty('securityCode');
    expect(item).toHaveProperty('reportDate');
    expect(item).toHaveProperty('itemName');
    expect(item).toHaveProperty('mainBusinessIncome');
    expect(item).toHaveProperty('mainBusinessCost');
    expect(typeof item.itemName).toBe('string');
    expect(typeof item.mainBusinessIncome).toBe('number');
  });
});

describe('EastmoneyClient - K线 API', () => {
  test('kline: 获取日K线数据', async () => {
    const result = await client.kline({ secid: SECID, klt: 101, limit: 10 });
    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeLessThanOrEqual(10);
    expect(result.length).toBeGreaterThan(0);
    const item = result[0];
    expect(item).toHaveProperty('date');
    expect(item).toHaveProperty('open');
    expect(item).toHaveProperty('close');
    expect(item).toHaveProperty('high');
    expect(item).toHaveProperty('low');
    expect(item).toHaveProperty('volume');
    expect(item).toHaveProperty('amount');
    expect(item).toHaveProperty('pct');
    expect(typeof item.date).toBe('string');
    expect(typeof item.open).toBe('number');
    expect(item.close).toBeGreaterThan(0);
  });
});

describe('EastmoneyClient - 实时行情 API', () => {
  test('getQuote: 通过选项获取行情', async () => {
    const result = await client.getQuote({ secid: SECID });
    expect(result).not.toBeNull();
    expect(result!.code).toBe('002415');
  });

  test('quoteCore: 获取核心行情数据', async () => {
    const result = await client.quoteCore(SECID);
    expect(result).not.toBeNull();
    expect(typeof result!.price).toBe('number');
    expect(typeof result!.high).toBe('number');
    expect(typeof result!.low).toBe('number');
    expect(typeof result!.open).toBe('number');
    expect(typeof result!.pct).toBe('number');
  });
});

describe('EastmoneyClient - 分时线 API', () => {
  test('trend: 获取分时数据（含元信息）', async () => {
    const result = await client.trend({ secid: SECID, ndays: 1 });
    // 非交易时段可能返回 null
    if (result) {
      expect(result.code).toBe('002415');
      expect(result.name).toBeTruthy();
      expect(typeof result.preClose).toBe('number');
      expect(result.data).toBeInstanceOf(Array);
    }
  });
});

describe('EastmoneyClient - 股票列表 API', () => {
  test('stockList: 获取股票列表', async () => {
    const result = await client.stockList({ pageSize: 5, withExtra: false });
    // console.log(result.list);
    expect(result.list).toBeInstanceOf(Array);
    expect(result.list.length).toBeLessThanOrEqual(5);
    expect(result.list.length).toBeGreaterThan(0);
    expect(result.list[0]).toHaveProperty('code');
    expect(result.list[0]).toHaveProperty('name');
    expect(result.list[0]).toHaveProperty('price');
  });
});

describe('EastmoneyClient - stock() 快捷方法', () => {
  test('stock(code): 通过代码自动识别市场', async () => {
    const stock = client.stock('002415');
    const daily = await stock.daily(5);
    expect(daily).toBeInstanceOf(Array);
    expect(daily.length).toBeGreaterThan(0);
    expect(daily[0].close).toBeGreaterThan(0);
  });

  test('stock(code).monthly(): 快捷获取月线', async () => {
    const result = await client.stock('002415').monthly(5);
    expect(result).toBeInstanceOf(Array);
  });
});

describe('EastmoneyClient - 工具方法', () => {
  test('utils.buildSecid: 构建证券ID', () => {
    const secid = client.utils.buildSecid('002415');
    expect(secid).toBe('0.002415');
  });

  test('utils.detectMarket: 检测市场', () => {
    expect(client.utils.detectMarket('002415')).toBe('SZ');
    expect(client.utils.detectMarket('600519')).toBe('SH');
    expect(client.utils.detectMarket('300001')).toBe('SZ');
  });

  test('utils.parseSecid: 解析证券ID', () => {
    const { market, code } = client.utils.parseSecid('0.002415');
    expect(market).toBe('SZ');
    expect(code).toBe('002415');
  });

  test('utils.toStockInfo: 转换股票信息', () => {
    const info = client.utils.toStockInfo({
      code: '002415',
      name: '海康威视',
      market: 0,
      marketType: 'SZ',
      price: 30,
      pct: 1.5,
      change: 0.5,
      volume: 100000,
      amount: 3000000,
      totalMarketCap: 300000000000,
      floatMarketCap: 280000000000,
      turnover: 0.5,
      industryName: '安防设备',
      areaName: '浙江',
      industryTags: ['安防', '视频监控'],
    });
    expect(info.code).toBe('002415');
    expect(info.name).toBe('海康威视');
    expect(info.market).toBe('SZ');
    expect(info.secid).toBe('0.002415');
  });
});
