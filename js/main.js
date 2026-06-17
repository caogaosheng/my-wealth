/* ============================================================
   My Wealth · main.js — 入口：状态 + 编排 + 覆盖层交互
   ============================================================ */

import { parseExcel } from './parser.js';
import { renderTrend, renderPie, renderBar, renderDaily, resizeAll, disposeAll } from './charts.js';
import {
  openOverlay, closeOverlay, initOverlayButtons,
  initModuleNav, initDetailTabs,
  renderKPIs, renderMonthTabs, renderOverlayTable,
  initKPICards, initUpload, showUploadHero, hideUploadHero,
} from './ui.js';
import { initThreeBackground } from './three-bg.js';

// ============================================================
// 状态
// ============================================================
let allData = [];
let currentMonth = 'all';
let overlayFilter = null;

window.__DEPS = { three: false, echarts: false, xlsx: false, ecgl: false };
window.__dbg = (tag, msg) => console.log(`[${tag}] ${msg}`);

// ============================================================
// 上传
// ============================================================
function handleFile(file) {
  if (!file) return;
  __dbg('UPLOAD', `${file.name} (${(file.size / 1024).toFixed(1)}KB)`);
  const reader = new FileReader();
  reader.onerror = () => alert('文件读取失败');
  reader.onload = e => {
    try {
      if (typeof XLSX === 'undefined') throw new Error('SheetJS 未加载');
      allData = parseExcel(e.target.result);
      __dbg('UPLOAD', `解析 ${allData.length} 条`);
      currentMonth = 'all';
      document.getElementById('fileStatus').textContent = `✅ ${allData.length} 条`;
      document.getElementById('dataRange').textContent = `${allData[0]?.date} ~ ${allData[allData.length - 1]?.date}`;
      renderDashboard();
    } catch (err) { __dbg('ERROR', err.message); console.error(err); alert('解析失败：' + err.message); }
  };
  reader.readAsArrayBuffer(file);
}

// ============================================================
// 仪表盘
// ============================================================
function renderDashboard() {
  if (!allData.length) return;
  hideUploadHero();
  renderMonthTabs(allData, currentMonth, month => { currentMonth = month; applyMainFilters(); });
  applyMainFilters();
}

function applyMainFilters() {
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  renderKPIs(filtered);
}

// ============================================================
// 模块 → 覆盖层
// ============================================================
function openModule(moduleId) {
  overlayFilter = null;
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  const titles = { trend: '月度支出趋势', pie: '支出分类占比', bar: '消费对方 Top 15', daily: '每日支出分布', table: '交易明细' };
  openOverlay(titles[moduleId]);

  if (moduleId === 'table') {
    // 明细模式：图表区隐藏，右侧占满
    const chartDom = document.getElementById('overlayChart');
    const left = document.getElementById('overlayLeft');
    const right = document.getElementById('overlayRight');
    if (chartDom) chartDom.style.display = 'none';
    if (left) left.style.flex = '0 0 0%';
    if (right) { right.style.flex = '1'; right.style.borderLeft = 'none'; }
    disposeAll();
  } else {
    renderModuleChart(moduleId, filtered);
  }

  renderOverlayTable(filtered);
}

function renderModuleChart(moduleId, filtered) {
  const filterFn = mkFilterFn(overlayFilter);
  const rightData = overlayFilter ? filtered.filter(filterFn) : filtered;

  switch (moduleId) {
    case 'trend':
      renderTrend(allData, filter => { overlayFilter = filter; renderOverlayTable(filtered.filter(mkFilterFn(filter))); });
      break;
    case 'pie':
      renderPie(filtered, filter => { overlayFilter = filter; renderOverlayTable(filtered.filter(mkFilterFn(filter))); });
      break;
    case 'bar':
      renderBar(filtered, filter => { overlayFilter = filter; renderOverlayTable(filtered.filter(mkFilterFn(filter))); });
      break;
    case 'daily':
      renderDaily(filtered, filter => { overlayFilter = filter; renderOverlayTable(filtered.filter(mkFilterFn(filter))); });
      break;
  }
  renderOverlayTable(rightData);
}

function mkFilterFn(f) {
  if (!f) return () => true;
  switch (f.type) {
    case 'month': return d => d.month === f.value;
    case 'category': return d => d.category === f.value;
    case 'counterparty': return d => d.counterparty === f.value;
    case 'date': return d => d.date === f.value;
    default: return () => true;
  }
}

// ============================================================
// 初始化
// ============================================================
function init() {
  __dbg('INIT', '启动');
  if (window.__DEPS.three) initThreeBackground();
  initOverlayButtons();
  initModuleNav(openModule);
  initDetailTabs(() => {
    const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
    renderOverlayTable(overlayFilter ? filtered.filter(mkFilterFn(overlayFilter)) : filtered);
  });
  initKPICards();
  initUpload(handleFile);
  showUploadHero();
  window.addEventListener('resize', resizeAll);
  __dbg('INIT', '就绪 ✅');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
