/* ============================================================
   My Wealth · charts.js — echarts-gl 3D 图表 + 点击交互
   降级：echarts-gl 不可用时回退 2D
   ============================================================ */

import { CAT_COLORS } from './parser.js';

let trendChart, pieChart, barChart, dailyChart, previewChart;
const hasGL = () => typeof echarts !== 'undefined' && echarts.gl && window.__DEPS.ecgl;

export function disposeAll() {
  [trendChart, pieChart, barChart, dailyChart, previewChart].forEach(c => { if (c && !c.isDisposed()) c.dispose(); });
  trendChart = pieChart = barChart = dailyChart = previewChart = null;
}

export function disposeOverlayCharts() {
  [trendChart, pieChart, barChart, dailyChart].forEach(c => { if (c && !c.isDisposed()) c.dispose(); });
  trendChart = pieChart = barChart = dailyChart = null;
}

export function resizeAll() {
  [trendChart, pieChart, barChart, dailyChart].forEach(c => { if (c && !c.isDisposed()) c.resize(); });
}

function getDom() { return document.getElementById('overlayChart'); }

// ============================================================
// 趋势 — bar3D
// ============================================================
export function renderTrend(allData, onClick) {
  const dom = getDom(); if (!dom) return;
  disposeAll();
  const expenses = allData.filter(d => d.ie === '支出');
  const mm = {}; expenses.forEach(d => { mm[d.month] = (mm[d.month] || 0) + d.amount; });
  const months = Object.keys(mm).sort();
  const maxV = Math.max(...Object.values(mm), 1);

  if (hasGL()) {
    trendChart = echarts.init(dom);
    trendChart.setOption({
      tooltip: {},
      grid3D: { boxWidth: months.length * 18, boxDepth: 30, boxHeight: 50, viewControl: { alpha: 25, beta: 20, distance: 160, autoRotate: true, autoRotateSpeed: 3 }, light: { main: { intensity: 1.2 }, ambient: { intensity: 0.6 } } },
      xAxis3D: { type: 'category', data: months, name: '', axisLabel: { fontSize: 11, color: '#555' } },
      yAxis3D: { type: 'category', data: ['支出'], axisLabel: { fontSize: 10, color: '#999' } },
      zAxis3D: { type: 'value', name: '金额', axisLabel: { fontSize: 10, formatter: v => v >= 10000 ? (v / 10000).toFixed(1) + '万' : v } },
      visualMap: { show: false, min: 0, max: maxV, inRange: { color: ['#c4e0ff', '#0071e3', '#5856d6'] } },
      series: [{
        type: 'bar3D', data: months.map((m, i) => [i, 0, +mm[m].toFixed(2)]),
        shading: 'lambert', barSize: 1.2, label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, formatter: p => months[p.data[0]] + '\n¥' + p.data[2].toFixed(0) } },
      }],
    });
  } else {
    // 2D 降级
    trendChart = echarts.init(dom);
    const values = months.map(m => +mm[m].toFixed(2));
    const avg = values.reduce((a, b) => a + b, 0) / (values.length || 1);
    trendChart.setOption({
      textStyle: { color: '#6e6e73' },
      grid: { left: 55, right: 20, top: 10, bottom: 30 },
      xAxis: { data: months, axisLabel: { color: '#8e8e93', fontSize: 11 } },
      yAxis: { axisLabel: { color: '#8e8e93', fontSize: 11, formatter: v => '¥' + (v >= 10000 ? (v / 10000).toFixed(1) + '万' : v) } },
      tooltip: { trigger: 'axis', valueFormatter: v => '¥' + v.toFixed(2) },
      series: [{
        type: 'line', data: values, smooth: true, symbol: 'circle', symbolSize: 10,
        lineStyle: { width: 3, color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#0071e3' }, { offset: 1, color: '#5856d6' }]) },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(0,113,227,.12)' }, { offset: 1, color: 'rgba(0,113,227,0)' }]) },
        markLine: { silent: true, symbol: 'none', data: [{ yAxis: avg }], lineStyle: { color: '#ff9500', type: 'dashed' }, label: { color: '#ff9500', fontSize: 11, formatter: '月均 ¥{c}' } },
      }],
    });
  }

  if (onClick) {
    trendChart.off('click');
    trendChart.on('click', params => {
      const idx = hasGL() ? params.data?.[0] : params.dataIndex;
      if (idx !== undefined && months[idx]) onClick({ type: 'month', value: months[idx] });
    });
  }
}

// ============================================================
// 分类占比 — scatter3D 气泡
// ============================================================
export function renderPie(data, onClick) {
  const dom = getDom(); if (!dom) return;
  if (pieChart && !pieChart.isDisposed()) pieChart.dispose();
  const expenses = data.filter(d => d.ie === '支出');
  const cm = {}; expenses.forEach(d => { cm[d.category] = (cm[d.category] || 0) + d.amount; });
  const entries = Object.entries(cm).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const colors = entries.map(([name]) => CAT_COLORS[name] || '#8e8e93');

  if (hasGL()) {
    pieChart = echarts.init(dom);
    const scatterData = entries.map(([name, v], i) => {
      const angle = (i / entries.length) * Math.PI * 2;
      const r = 6 + v / (entries[0]?.[1] || 1) * 3;
      return { name, value: [Math.cos(angle) * r, Math.sin(angle) * r, +v.toFixed(2)], itemStyle: { color: colors[i] } };
    });

    pieChart.setOption({
      tooltip: { formatter: p => `${p.name}<br/>¥${Number(p.value[2]).toFixed(2)}` },
      grid3D: { boxWidth: 30, boxDepth: 30, boxHeight: 10, viewControl: { alpha: 30, beta: 30, autoRotate: true, autoRotateSpeed: 4, distance: 100 }, light: { main: { intensity: 1.5 }, ambient: { intensity: 0.5 } } },
      xAxis3D: { type: 'value', axisLabel: { show: false }, axisLine: { show: false }, splitLine: { show: false } },
      yAxis3D: { type: 'value', axisLabel: { show: false }, axisLine: { show: false }, splitLine: { show: false } },
      zAxis3D: { type: 'value', axisLabel: { fontSize: 10, formatter: v => '¥' + (v >= 10000 ? (v / 10000).toFixed(1) + '万' : v) } },
      series: [{
        type: 'scatter3D', data: scatterData.map(d => d.value),
        symbolSize: v => 8 + (v[2] / (entries[0]?.[1] || 1)) * 16,
        itemStyle: { opacity: 0.85 },
        emphasis: { label: { show: true, formatter: p => scatterData[p.dataIndex]?.name || '', fontSize: 14, fontWeight: 'bold' } },
      }],
      visualMap: { show: false, min: 0, max: entries[0]?.[1] || 100, inRange: { color: colors } },
    });
  } else {
    // 2D 降级
    pieChart = echarts.init(dom);
    pieChart.setOption({
      tooltip: { trigger: 'item', valueFormatter: v => '¥' + v.toFixed(2) },
      legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: '#6e6e73', fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
      series: [{
        type: 'pie', radius: ['48%', '78%'], center: ['38%', '50%'],
        avoidLabelOverlap: false, itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 15, fontWeight: 'bold' } },
        data: entries.map(([name, value]) => ({ name, value: +value.toFixed(2), itemStyle: { color: colors[entries.indexOf([name, value])] } })),
      }],
    });
  }

  if (onClick) {
    pieChart.off('click');
    pieChart.on('click', params => {
      const name = params.name || params.seriesName;
      if (name) onClick({ type: 'category', value: name });
    });
  }
}

// ============================================================
// Top 15 — bar3D
// ============================================================
export function renderBar(data, onClick) {
  const dom = getDom(); if (!dom) return;
  if (barChart && !barChart.isDisposed()) barChart.dispose();
  const expenses = data.filter(d => d.ie === '支出');
  const cpm = {}; expenses.forEach(d => { cpm[d.counterparty] = (cpm[d.counterparty] || 0) + d.amount; });
  const top = Object.entries(cpm).sort((a, b) => b[1] - a[1]).slice(0, 15);
  const names = top.map(t => t[0].length > 8 ? t[0].slice(0, 7) + '…' : t[0]).reverse();
  const values = top.map(t => +t[1].toFixed(2)).reverse();
  const maxV = Math.max(...values, 1);

  barChart = echarts.init(dom);

  if (hasGL()) {
    barChart.setOption({
      tooltip: {},
      grid3D: { boxWidth: 120, boxDepth: 30, boxHeight: 50, viewControl: { alpha: 20, beta: 25, distance: 100, autoRotate: true, autoRotateSpeed: 3 } },
      xAxis3D: { type: 'category', data: names, axisLabel: { fontSize: 10, color: '#555', rotate: 15 } },
      yAxis3D: { type: 'category', data: ['金额'], axisLabel: { fontSize: 10, color: '#999' } },
      zAxis3D: { type: 'value', axisLabel: { fontSize: 10, formatter: v => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v } },
      visualMap: { show: false, min: 0, max: maxV, inRange: { color: ['#c4e0ff', '#0071e3', '#5856d6'] } },
      series: [{ type: 'bar3D', data: values.map((v, i) => [i, 0, v]), shading: 'lambert', emphasis: { label: { show: true, fontSize: 12, formatter: p => '¥' + p.data[2].toFixed(0) } } }],
    });
  } else {
    barChart.setOption({
      textStyle: { color: '#6e6e73' },
      grid: { left: 110, right: 20, top: 10, bottom: 30 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: v => '¥' + v.toFixed(2) },
      xAxis: { type: 'value', axisLabel: { color: '#8e8e93', fontSize: 11 } },
      yAxis: { type: 'category', data: names, axisLabel: { color: '#1d1d1f', fontSize: 11 } },
      series: [{ type: 'bar', data: values, itemStyle: { borderRadius: [0, 8, 8, 0], color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#0071e3' }, { offset: 1, color: '#5856d6' }]) }, label: { show: true, position: 'right', color: '#8e8e93', fontSize: 10 } }],
    });
  }

  if (onClick) {
    barChart.off('click');
    barChart.on('click', params => {
      const idx = params.dataIndex !== undefined ? params.dataIndex : (params.data?.[0]);
      // bar3D: reversed, so original = top[14 - idx]; 2D: same
      const name = top[top.length - 1 - idx]?.[0];
      if (name) onClick({ type: 'counterparty', value: name });
    });
  }
}

// ============================================================
// 每日分布 — bar3D
// ============================================================
export function renderDaily(data, onClick) {
  const dom = getDom(); if (!dom) return;
  if (dailyChart && !dailyChart.isDisposed()) dailyChart.dispose();
  const expenses = data.filter(d => d.ie === '支出');
  const dm = {}; expenses.forEach(d => { dm[d.date] = (dm[d.date] || 0) + d.amount; });
  const entries = Object.entries(dm).sort((a, b) => a[0].localeCompare(b[0]));
  const labels = entries.map(e => e[0].substring(5));
  const values = entries.map(e => +e[1].toFixed(2));
  const maxV = Math.max(...values, 1);

  dailyChart = echarts.init(dom);

  if (hasGL()) {
    const colors = values.map(v => { const r = v / maxV; return r > .7 ? '#ff3b30' : r > .4 ? '#ff9500' : r > .15 ? '#007aff' : '#34c759'; });
    dailyChart.setOption({
      tooltip: {},
      grid3D: { boxWidth: entries.length * 3.5, boxDepth: 30, boxHeight: 50, viewControl: { alpha: 25, beta: 25, distance: entries.length < 30 ? 120 : 200, autoRotate: true, autoRotateSpeed: 4 } },
      xAxis3D: { type: 'category', data: labels, axisLabel: { fontSize: 9, color: '#555', rotate: entries.length > 30 ? 30 : 0, interval: entries.length > 30 ? 3 : 0 } },
      yAxis3D: { type: 'category', data: ['日支出'], axisLabel: { fontSize: 10, color: '#999' } },
      zAxis3D: { type: 'value', axisLabel: { fontSize: 10, formatter: v => '¥' + v } },
      visualMap: { show: false, min: 0, max: maxV, inRange: { color: ['#c4e0ff', '#0071e3', '#ff9500', '#ff3b30'] } },
      series: [{ type: 'bar3D', data: values.map((v, i) => ({ value: [i, 0, v], itemStyle: { color: colors[i] } })), shading: 'lambert' }],
    });
  } else {
    dailyChart.setOption({
      textStyle: { color: '#6e6e73' },
      grid: { left: 55, right: 20, top: 10, bottom: 30 },
      tooltip: { trigger: 'axis', valueFormatter: v => '¥' + v.toFixed(2) },
      xAxis: { data: labels, axisLabel: { color: '#8e8e93', fontSize: 10, rotate: entries.length > 35 ? 45 : 0 } },
      yAxis: { axisLabel: { color: '#8e8e93', fontSize: 11 } },
      series: [{ type: 'bar', data: values, itemStyle: { borderRadius: [4, 4, 0, 0], color: p => { const r = p.value / maxV; return r > .7 ? '#ff3b30' : r > .4 ? '#ff9500' : r > .15 ? '#007aff' : '#34c759'; } } }],
    });
  }

  if (onClick) {
    dailyChart.off('click');
    dailyChart.on('click', params => {
      const idx = hasGL() ? params.data?.[0] : params.dataIndex;
      if (idx !== undefined && entries[idx]) onClick({ type: 'date', value: entries[idx][0] });
    });
  }
}

// ============================================================
// 预览区 — 月度趋势（2D 紧凑版）
// ============================================================
export function renderPreviewTrend(allData) {
  const dom = document.getElementById('previewChartBox');
  if (!dom) return;
  if (previewChart && !previewChart.isDisposed()) previewChart.dispose();
  previewChart = echarts.init(dom);

  const mm = {};
  allData.forEach(d => { if (d.ie === '支出') mm[d.month] = (mm[d.month] || 0) + d.amount; });
  const months = Object.keys(mm).sort();
  const values = months.map(m => +mm[m].toFixed(2));
  const avg = values.reduce((a, b) => a + b, 0) / (values.length || 1);

  previewChart.setOption({
    textStyle: { color: '#6e6e73' },
    grid: { left: 55, right: 20, top: 15, bottom: 30 },
    title: { text: '📈 月度支出趋势', left: 'center', textStyle: { fontSize: 14, fontWeight: 600, color: '#1d1d1f' } },
    xAxis: { data: months, axisLabel: { color: '#8e8e93', fontSize: 11 } },
    yAxis: { splitLine: { lineStyle: { color: '#f0f0f0' } }, axisLabel: { color: '#8e8e93', fontSize: 11, formatter: v => '¥' + (v >= 10000 ? (v / 10000).toFixed(1) + '万' : v) } },
    tooltip: { trigger: 'axis', valueFormatter: v => '¥' + v.toFixed(2) },
    series: [{
      type: 'line', data: values, smooth: true, symbol: 'circle', symbolSize: 8,
      lineStyle: { width: 2.5, color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#0071e3' }, { offset: 1, color: '#5856d6' }]) },
      itemStyle: { color: '#0071e3', borderColor: '#fff', borderWidth: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(0,113,227,.1)' }, { offset: 1, color: 'rgba(0,113,227,0)' }]) },
      markLine: { silent: true, symbol: 'none', data: [{ yAxis: avg }], lineStyle: { color: '#ff9500', type: 'dashed' }, label: { color: '#ff9500', fontSize: 10, formatter: '月均 ¥{c}' } },
    }],
  });
}

// ============================================================
// 收入分类占比（2D 环形图）
// ============================================================
export function renderIncomePie(data, onClick) {
  const dom = document.getElementById('overlayChart');
  if (!dom) return;
  if (pieChart && !pieChart.isDisposed()) pieChart.dispose();
  const incomes = data.filter(d => d.ie === '收入');
  const cm = {};
  incomes.forEach(d => { const cat = d.category === '📥 收入' ? '📥 收入' : (d.category || '其他'); cm[cat] = (cm[cat] || 0) + d.amount; });
  const entries = Object.entries(cm).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const colors = ['#34c759', '#007aff', '#ff9500', '#af52de', '#5856d6', '#ff2d55', '#8e8e93'];

  pieChart = echarts.init(dom);
  pieChart.setOption({
    tooltip: { trigger: 'item', valueFormatter: v => '¥' + v.toFixed(2) },
    legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: '#6e6e73', fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie', radius: ['48%', '78%'], center: ['38%', '50%'],
      avoidLabelOverlap: false, itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 15, fontWeight: 'bold' } },
      data: entries.map(([name, value], i) => ({ name, value: +value.toFixed(2), itemStyle: { color: colors[i % colors.length] } })),
    }],
  });

  if (onClick) {
    pieChart.off('click');
    pieChart.on('click', params => { if (params.name) onClick({ type: 'category', value: params.name }); });
  }
}
