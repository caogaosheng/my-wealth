/* ============================================================
   My Wealth · main.js — 入口：状态 + 编排 + 覆盖层
   ============================================================ */

import { parseExcel } from './parser.js';
import { renderTrend, renderPie, renderBar, renderDaily, renderPreviewTrend, renderIncomePie, resizeAll, disposeOverlayCharts } from './charts.js';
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
let pieMode = 'expense'; // 'expense' | 'income'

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
  // 预览区渲染月度趋势
  setTimeout(() => renderPreviewTrend(allData), 100);
}

function applyMainFilters() {
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  renderKPIs(filtered);
  // 刷新预览趋势
  setTimeout(() => renderPreviewTrend(allData), 50);
}

// ============================================================
// 模块 → 覆盖层
// ============================================================
function openModule(moduleId) {
  overlayFilter = null;
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  const titles = { pie: '分类占比', bar: '消费对方 Top 15', daily: '每日支出分布', table: '交易明细' };
  openOverlay(titles[moduleId]);

  if (moduleId === 'table') {
    const cd = document.getElementById('overlayChart');
    const left = document.getElementById('overlayLeft');
    const right = document.getElementById('overlayRight');
    if (cd) cd.style.display = 'none';
    if (left) left.style.flex = '0 0 0%';
    if (right) { right.style.flex = '1'; right.style.borderLeft = 'none'; }
    disposeOverlayCharts();
  } else if (moduleId === 'pie') {
    // 添加支出/收入切换按钮
    addPieToggle(filtered);
    renderPieChart(filtered);
  } else {
    removePieToggle();
    renderModuleChart(moduleId, filtered);
  }

  renderOverlayTable(filtered);
}

function addPieToggle(filtered) {
  const topLeft = document.querySelector('.overlay-top-left');
  if (!topLeft || document.getElementById('pieToggle')) return;
  const toggle = document.createElement('div');
  toggle.id = 'pieToggle';
  toggle.style.cssText = 'display:flex;gap:4px;margin-left:16px';
  toggle.innerHTML = `
    <button class="detail-tab active" data-pie="expense">支出占比</button>
    <button class="detail-tab" data-pie="income">收入占比</button>
  `;
  topLeft.appendChild(toggle);
  toggle.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      toggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      pieMode = btn.dataset.pie;
      pieMode === 'expense' ? renderPieChart(filtered) : renderIncomeChart(filtered);
      renderOverlayTable(filtered); // 清空筛选
    });
  });
}

function removePieToggle() {
  const toggle = document.getElementById('pieToggle');
  if (toggle) toggle.remove();
  pieMode = 'expense';
}

function renderPieChart(filtered) {
  overlayFilter = null;
  renderPie(filtered, filter => { overlayFilter = filter; renderOverlayTable(filtered.filter(mkFilterFn(filter))); });
}

function renderIncomeChart(filtered) {
  overlayFilter = null;
  renderIncomePie(filtered, filter => { overlayFilter = filter; renderOverlayTable(filtered.filter(mkFilterFn(filter))); });
}

function renderModuleChart(moduleId, filtered) {
  const filterFn = mkFilterFn(overlayFilter);
  const rightData = overlayFilter ? filtered.filter(filterFn) : filtered;

  switch (moduleId) {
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
