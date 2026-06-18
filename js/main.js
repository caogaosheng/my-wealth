/* ============================================================
   My Wealth · main.js — 入口：状态 + 编排 + 覆盖层
   支持微信 (xlsx) + 支付宝 (csv) 双数据源
   上传流程：选文件暂存 → 用户确认 → 解析分析
   ============================================================ */

import { parseExcel, parseAlipayCSV } from './parser.js';
import { renderTrend, renderPie, renderBar, renderDaily, renderPreviewTrend, renderIncomePie, resizeAll, disposeOverlayCharts } from './charts.js';
import {
  openOverlay, closeOverlay, initOverlayButtons,
  initModuleNav, initDetailTabs,
  renderKPIs, renderMonthTabs, renderOverlayTable,
  initKPICards, initUpload, showUploadHero, hideUploadHero, setSortMode,
} from './ui.js';
import { initThreeBackground } from './three-bg.js';

// ============================================================
// 状态 — 双数据源
// ============================================================
let wechatData = [];
let alipayData = [];
let dataSource = 'all';  // 'all' | 'wechat' | 'alipay'
let currentMonth = 'all';
let overlayFilter = null;
let pieMode = 'expense'; // 'expense' | 'income'

// 暂存文件（用户选完但未确认）
let stagedWechat = null;   // { file, name }
let stagedAlipay = null;   // { file, name }

window.__DEPS = { three: false, echarts: false, xlsx: false, ecgl: false };
window.__dbg = (tag, msg) => console.log(`[${tag}] ${msg}`);

// ============================================================
// 数据源计算
// ============================================================
function getAllData() {
  const pool = [];
  if (dataSource === 'all' || dataSource === 'wechat') pool.push(...wechatData);
  if (dataSource === 'all' || dataSource === 'alipay') pool.push(...alipayData);
  return pool.sort((a, b) => a.time.localeCompare(b.time));
}

function getFileStatus() {
  const parts = [];
  if (wechatData.length) parts.push(`💬 ${wechatData.length}条`);
  if (alipayData.length) parts.push(`💙 ${alipayData.length}条`);
  return parts.length ? '✅ ' + parts.join(' · ') : '';
}

function getDataRange(allData) {
  if (!allData.length) return '上传账单开始';
  const sorted = [...allData].sort((a, b) => a.date.localeCompare(b.date));
  return `${sorted[0]?.date} ~ ${sorted[sorted.length - 1]?.date}`;
}

// ============================================================
// 上传 — 步骤1：暂存文件（不解析）
// ============================================================
function stageFile(file, source) {
  if (!file) return;
  __dbg('STAGE', `${source} ${file.name} (${(file.size / 1024).toFixed(1)}KB)`);

  if (source === 'alipay') {
    stagedAlipay = { file, name: file.name };
  } else {
    stagedWechat = { file, name: file.name };
  }
  updateStageUI();
}

// 更新上传页面的文件状态 + 确认按钮
function updateStageUI() {
  const wxEl = document.getElementById('stagedWechat');
  const aliEl = document.getElementById('stagedAlipay');
  const btnEl = document.getElementById('confirmBtn');

  if (wxEl) wxEl.textContent = stagedWechat ? `💬 ${stagedWechat.name}` : '';
  if (aliEl) aliEl.textContent = stagedAlipay ? `💙 ${stagedAlipay.name}` : '';

  // 至少选了一个文件才显示确认按钮
  if (btnEl) btnEl.style.display = (stagedWechat || stagedAlipay) ? '' : 'none';
}

// ============================================================
// 上传 — 步骤2：确认 → 解析 → 渲染
// ============================================================
function confirmAnalysis() {
  let pending = 0;
  let errors = [];

  // 解析微信
  if (stagedWechat) {
    pending++;
    const reader = new FileReader();
    reader.onerror = () => { pending--; errors.push('微信文件读取失败'); checkDone(); };
    reader.onload = e => {
      try {
        if (typeof XLSX === 'undefined') throw new Error('SheetJS 未加载');
        wechatData = parseExcel(e.target.result);
        __dbg('PARSE', `微信 ${wechatData.length} 条`);
      } catch (err) {
        errors.push('微信: ' + err.message);
      }
      pending--; checkDone();
    };
    reader.readAsArrayBuffer(stagedWechat.file);
  }

  // 解析支付宝
  if (stagedAlipay) {
    pending++;
    const reader = new FileReader();
    reader.onerror = () => { pending--; errors.push('支付宝文件读取失败'); checkDone(); };
    reader.onload = e => {
      try {
        // 支付宝 CSV 在 Windows 上导出为 GBK 编码，用 TextDecoder 解码
        const buf = e.target.result;
        let text;
        try {
          text = new TextDecoder('gbk', { fatal: false }).decode(buf);
        } catch (_) {
          // 如果浏览器不支持 GBK，回退 UTF-8
          text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
        }
        alipayData = parseAlipayCSV(text);
        __dbg('PARSE', `支付宝 ${alipayData.length} 条`);
      } catch (err) {
        __dbg('ERROR', err.message); console.error(err);
        errors.push('支付宝: ' + err.message);
      }
      pending--; checkDone();
    };
    reader.readAsArrayBuffer(stagedAlipay.file);
  }

  // 如果没有暂存文件就点确认，直接返回
  if (pending === 0) return;

  function checkDone() {
    if (pending > 0) return;

    if (errors.length) {
      alert('解析失败：\n' + errors.join('\n'));
      return;
    }

    // 全部解析成功 → 渲染仪表盘
    currentMonth = 'all';
    document.getElementById('fileStatus').textContent = getFileStatus();
    document.getElementById('dataRange').textContent = getDataRange(getAllData());
    renderDashboard();
  }
}

// ============================================================
// 仪表盘
// ============================================================
function renderDashboard() {
  const allData = getAllData();
  if (!allData.length) return;
  hideUploadHero();
  renderMonthTabs(allData, currentMonth, month => { currentMonth = month; applyMainFilters(); });
  applyMainFilters();
  setTimeout(() => renderPreviewTrend(getAllData()), 100);
}

function applyMainFilters() {
  const allData = getAllData();
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  renderKPIs(filtered);
  setTimeout(() => renderPreviewTrend(getAllData()), 50);
}

// ============================================================
// 模块 → 覆盖层
// ============================================================
function openModule(moduleId) {
  overlayFilter = null;
  const allData = getAllData();
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  const titles = { pie: '分类占比', bar: '消费对方 Top 15', daily: '每日支出分布', table: '交易明细' };
  openOverlay(titles[moduleId]);

  // 表格模块：显示排序按钮
  const sortEl = document.getElementById('overlaySort');
  if (sortEl) sortEl.style.display = moduleId === 'table' ? 'flex' : 'none';

  if (moduleId === 'table') {
    const cd = document.getElementById('overlayChart');
    const left = document.getElementById('overlayLeft');
    const right = document.getElementById('overlayRight');
    if (cd) cd.style.display = 'none';
    if (left) left.style.flex = '0 0 0%';
    if (right) { right.style.flex = '1'; right.style.borderLeft = 'none'; }
    disposeOverlayCharts();
  } else if (moduleId === 'pie') {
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
// 数据源切换
// ============================================================
function initSourceTabs() {
  const tabs = document.querySelectorAll('#sourceTabs .source-tab');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      dataSource = btn.dataset.source;
      currentMonth = 'all';
      renderDashboard();
    });
  });
}

// 排序切换
function initSortToggle() {
  document.querySelectorAll('#overlaySort .detail-sort').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#overlaySort .detail-sort').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setSortMode(btn.dataset.sort);
      const allData = getAllData();
      const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
      renderOverlayTable(overlayFilter ? filtered.filter(mkFilterFn(overlayFilter)) : filtered);
    });
  });
}

// ============================================================
// 重新开始（从 header "更新" 按钮触发）
// ============================================================
function resetAll() {
  wechatData = []; alipayData = [];
  stagedWechat = null; stagedAlipay = null;
  dataSource = 'all'; currentMonth = 'all';
  document.getElementById('fileStatus').textContent = '';
  document.getElementById('dataRange').textContent = '上传账单开始';
  updateStageUI();
  showUploadHero();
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
    const allData = getAllData();
    const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
    renderOverlayTable(overlayFilter ? filtered.filter(mkFilterFn(overlayFilter)) : filtered);
  });
  initKPICards();
  initUpload(stageFile);
  initSourceTabs();
  initSortToggle();
  showUploadHero();

  // 确认按钮
  const confirmBtn = document.getElementById('confirmBtn');
  if (confirmBtn) confirmBtn.addEventListener('click', confirmAnalysis);

  // header 更新按钮
  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) resetBtn.addEventListener('click', resetAll);

  window.addEventListener('resize', resizeAll);
  window.__resetAll = resetAll; // 暴露给 inline onclick
  __dbg('INIT', '就绪 ✅');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
