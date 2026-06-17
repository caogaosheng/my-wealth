/* ============================================================
   My Wealth · charts.js — ECharts 图表渲染
   导出: initCharts(), chartTheme(), resizeAllCharts(), renderXxx()
   ============================================================ */

import { CAT_COLORS } from './parser.js';

// ----- 图表实例 -----
let trendChart = null;
let pieChart = null;
let barChart = null;
let dailyChart = null;

// ----- 通用 ECharts 主题 -----
export function chartTheme() {
  return {
    textStyle: { color: '#6e6e73' },
    grid: { left: 55, right: 20, top: 10, bottom: 30 },
    xAxis: {
      axisLine: { lineStyle: { color: '#e5e5ea' } },
      axisTick: { show: false },
      axisLabel: { color: '#8e8e93', fontSize: 11 },
    },
    yAxis: {
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      axisLabel: { color: '#8e8e93', fontSize: 11, formatter: '¥{value}' },
    },
  };
}

// ----- 初始化/销毁图表实例 -----
export function initCharts() {
  disposeAll();
  const trendDom = document.getElementById('chartTrend');
  const pieDom = document.getElementById('chartPie');
  const barDom = document.getElementById('chartBar');
  const dailyDom = document.getElementById('chartDaily');
  if (trendDom) trendChart = echarts.init(trendDom);
  if (pieDom) pieChart = echarts.init(pieDom);
  if (barDom) barChart = echarts.init(barDom);
  if (dailyDom) dailyChart = echarts.init(dailyDom);
}

export function disposeAll() {
  [trendChart, pieChart, barChart, dailyChart].forEach(c => { if (c) { c.dispose(); } });
  trendChart = pieChart = barChart = dailyChart = null;
}

// ----- 月度趋势 -----
export function renderTrend(allData) {
  if (!trendChart) return;
  const monthlyMap = {};
  allData.forEach(d => { if (d.ie === '支出') monthlyMap[d.month] = (monthlyMap[d.month] || 0) + d.amount; });
  const months = Object.keys(monthlyMap).sort();
  const values = months.map(m => +monthlyMap[m].toFixed(2));
  const avg = values.reduce((a, b) => a + b, 0) / (values.length || 1);

  trendChart.setOption({
    ...chartTheme(),
    tooltip: { trigger: 'axis', valueFormatter: v => '¥' + v.toFixed(2) },
    xAxis: { ...chartTheme().xAxis, data: months },
    yAxis: { ...chartTheme().yAxis, axisLabel: { ...chartTheme().yAxis.axisLabel, formatter: v => '¥' + (v >= 10000 ? (v / 10000).toFixed(1) + '万' : v) } },
    series: [{
      type: 'line', data: values, smooth: true, symbol: 'circle', symbolSize: 10,
      lineStyle: { width: 3, color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#0071e3' }, { offset: 1, color: '#5856d6' }]) },
      itemStyle: { color: '#0071e3', borderColor: '#fff', borderWidth: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(0,113,227,.12)' }, { offset: 1, color: 'rgba(0,113,227,0)' }]) },
      markLine: { silent: true, symbol: 'none', data: [{ yAxis: avg, name: '月均' }], lineStyle: { color: '#ff9500', type: 'dashed', width: 1.5 }, label: { color: '#ff9500', fontSize: 11, formatter: '月均 ¥{c}' } },
    }],
  });
}

// ----- 分类饼图 -----
export function renderPie(data) {
  if (!pieChart) return;
  const expenses = data.filter(d => d.ie === '支出');
  const catMap = {};
  expenses.forEach(d => { catMap[d.category] = (catMap[d.category] || 0) + d.amount; });
  const entries = Object.entries(catMap).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

  pieChart.setOption({
    tooltip: { trigger: 'item', valueFormatter: v => '¥' + v.toFixed(2) },
    legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: '#6e6e73', fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie', radius: ['48%', '78%'], center: ['38%', '50%'],
      avoidLabelOverlap: false, itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 15, fontWeight: 'bold' } },
      data: entries.map(([name, value]) => ({ name, value: +value.toFixed(2), itemStyle: { color: CAT_COLORS[name] || '#8e8e93' } })),
    }],
  });
}

// ----- 消费对方 Top 15 -----
export function renderBar(data) {
  if (!barChart) return;
  const expenses = data.filter(d => d.ie === '支出');
  const cpMap = {};
  expenses.forEach(d => { cpMap[d.counterparty] = (cpMap[d.counterparty] || 0) + d.amount; });
  const top = Object.entries(cpMap).sort((a, b) => b[1] - a[1]).slice(0, 15);

  barChart.setOption({
    ...chartTheme(),
    grid: { ...chartTheme().grid, left: 110 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: v => '¥' + v.toFixed(2) },
    xAxis: { ...chartTheme().xAxis, type: 'value', axisLabel: { ...chartTheme().xAxis.axisLabel, formatter: v => '¥' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v) } },
    yAxis: { type: 'category', data: top.map(t => t[0]).reverse(), axisLabel: { color: '#1d1d1f', fontSize: 11, width: 100, overflow: 'truncate' }, axisLine: { lineStyle: { color: '#e5e5ea' } } },
    series: [{
      type: 'bar', data: top.map(t => +t[1].toFixed(2)).reverse(),
      itemStyle: { borderRadius: [0, 8, 8, 0], color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#0071e3' }, { offset: 1, color: '#5856d6' }]) },
      label: { show: true, position: 'right', color: '#8e8e93', fontSize: 10, formatter: p => '¥' + (p.value >= 1000 ? (p.value / 1000).toFixed(1) + 'k' : p.value) },
    }],
  });
}

// ----- 每日支出分布 -----
export function renderDaily(data) {
  if (!dailyChart) return;
  const expenses = data.filter(d => d.ie === '支出');
  const dailyMap = {};
  expenses.forEach(d => { dailyMap[d.date] = (dailyMap[d.date] || 0) + d.amount; });
  const entries = Object.entries(dailyMap).sort((a, b) => a[0].localeCompare(b[0]));
  const maxVal = Math.max(...entries.map(e => e[1]), 1);

  dailyChart.setOption({
    ...chartTheme(),
    tooltip: { trigger: 'axis', valueFormatter: v => '¥' + v.toFixed(2) },
    xAxis: { ...chartTheme().xAxis, data: entries.map(e => e[0].substring(5)), axisLabel: { ...chartTheme().xAxis.axisLabel, rotate: entries.length > 35 ? 45 : 0, fontSize: 10 } },
    yAxis: { ...chartTheme().yAxis },
    series: [{
      type: 'bar', data: entries.map(e => +e[1].toFixed(2)),
      itemStyle: {
        borderRadius: [4, 4, 0, 0],
        color: p => { const r = p.value / maxVal; return r > .7 ? '#ff3b30' : r > .4 ? '#ff9500' : r > .15 ? '#007aff' : '#34c759'; },
      },
    }],
  });
}

// ----- 响应式缩放 -----
export function resizeAllCharts() {
  [trendChart, pieChart, barChart, dailyChart].forEach(c => { if (c && !c.isDisposed()) c.resize(); });
}
