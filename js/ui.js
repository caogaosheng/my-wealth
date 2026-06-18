/* ============================================================
   My Wealth · ui.js — 覆盖层/导航/Windows按钮/KPI/表格/排序
   ============================================================ */

import { CAT_COLORS, fmtMoney } from './parser.js';
import { resizeAll } from './charts.js';

let currentTab = 'out';
let sortMode = 'amount'; // 'amount' | 'time'
export function setSortMode(mode) { sortMode = mode; }
export function getSortMode() { return sortMode; }
export function getCurrentTab() { return currentTab; }

let isMaximized = false;

// ----- 覆盖层 -----
export function openOverlay(title) {
  const overlay = document.getElementById('overlay');
  const titleEl = document.getElementById('overlayTitle');
  if (!overlay) return;
  titleEl.textContent = title;
  overlay.classList.add('open');
  isMaximized = false;
  const panel = overlay.querySelector('.overlay-panel');
  if (panel) panel.classList.remove('maximized');
  // 确保图表容器可见
  restoreChartLayout();
}

export function closeOverlay() {
  const overlay = document.getElementById('overlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  isMaximized = false;
  const panel = overlay.querySelector('.overlay-panel');
  if (panel) panel.classList.remove('maximized');
  import('./charts.js').then(m => m.disposeOverlayCharts());
  restoreChartLayout();
}

export function toggleMaximize() {
  const panel = document.querySelector('.overlay-panel');
  if (!panel) return;
  isMaximized = !isMaximized;
  panel.classList.toggle('maximized', isMaximized);
  setTimeout(() => import('./charts.js').then(m => m.resizeAll()), 500);
}

function restoreChartLayout() {
  const chartDom = document.getElementById('overlayChart');
  const left = document.getElementById('overlayLeft');
  const right = document.getElementById('overlayRight');
  if (chartDom) chartDom.style.display = '';
  if (left) left.style.flex = '';
  if (right) { right.style.width = ''; right.style.borderLeft = ''; right.style.flex = ''; }
}

export function initOverlayButtons() {
  document.getElementById('btnClose')?.addEventListener('click', closeOverlay);
  document.getElementById('btnMin')?.addEventListener('click', closeOverlay);
  document.getElementById('btnMax')?.addEventListener('click', toggleMaximize);
  document.querySelector('.overlay-bg')?.addEventListener('click', closeOverlay);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeOverlay(); });
}

// ----- 模块导航 -----
export function initModuleNav(onSelect) {
  document.querySelectorAll('.module-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.module-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onSelect(btn.dataset.module);
    });
  });
}

// ----- 右侧明细（支持金额/时间双排序 + 来源列） -----
export function renderOverlayTable(data) {
  let rows;
  if (currentTab === 'out') rows = data.filter(d => d.ie === '支出');
  else if (currentTab === 'in') rows = data.filter(d => d.ie === '收入');
  else rows = [...data];
  rows.sort((a, b) => sortMode === 'time'
    ? a.time.localeCompare(b.time)
    : b.amount - a.amount);

  setText('tabOutCount', '(' + data.filter(d => d.ie === '支出').length + ')');
  setText('tabInCount', '(' + data.filter(d => d.ie === '收入').length + ')');

  // 检测是否双数据源
  const hasWechat = rows.some(d => d.source === 'wechat');
  const hasAlipay = rows.some(d => d.source === 'alipay');
  const showSource = hasWechat && hasAlipay;

  const tbody = document.getElementById('overlayTable');
  if (!tbody) return;
  tbody.innerHTML = rows.map(d => `
    <tr>
      <td>${d.date}</td>
      <td><span class="cat-badge" style="background:${hexToRgba(CAT_COLORS[d.category]||'#8e8e93',.12)};color:${CAT_COLORS[d.category]||'#8e8e93'}">${d.category}</span></td>
      <td>${escHtml(d.counterparty)}</td>
      <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escHtml(d.product)}">${escHtml(d.product)}</td>
      <td class="${d.ie==='支出'?'amount-out':'amount-in'}" style="text-align:right">${d.ie==='支出'?'-':'+'}¥${d.amount.toFixed(2)}</td>
      ${showSource ? `<td class="source-tag">${d.source==='wechat'?'💬':'💙'}</td>` : ''}
    </tr>
  `).join('');

  // 更新表头
  updateTableHeader(showSource);
}

function updateTableHeader(showSource) {
  // 找到 overlay 中的 table thead 并更新
  const theadTr = document.querySelector('#overlayTable').closest('table')?.querySelector('thead tr');
  if (!theadTr) return;
  const existing = theadTr.querySelector('.th-source');
  if (showSource && !existing) {
    const th = document.createElement('th');
    th.textContent = '来源';
    th.className = 'th-source';
    th.style.width = '44px';
    theadTr.appendChild(th);
  } else if (!showSource && existing) {
    existing.remove();
  }
}

export function initDetailTabs(onChange) {
  document.querySelectorAll('#detailTabs .detail-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#detailTabs .detail-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTab = btn.dataset.tab;
      onChange();
    });
  });
}

// ----- KPI -----
export function renderKPIs(filtered) {
  const expenses = filtered.filter(d => d.ie === '支出');
  const incomes = filtered.filter(d => d.ie === '收入');
  const totalOut = expenses.reduce((s, d) => s + d.amount, 0);
  const totalIn = incomes.reduce((s, d) => s + d.amount, 0);
  const dates = [...new Set(expenses.map(d => d.date))];

  setText('kpiOut', '¥' + fmtMoney(totalOut));
  setText('kpiOutSub', expenses.length + ' 笔支出');
  setText('kpiIn', '¥' + fmtMoney(totalIn));
  setText('kpiInSub', incomes.length + ' 笔收入');
  const net = totalIn - totalOut;
  setText('kpiNet', (net >= 0 ? '+' : '-') + '¥' + fmtMoney(net));
  setText('kpiAvg', dates.length ? '¥' + fmtMoney(totalOut / dates.length) : '--');
  setText('kpiAvgSub', dates.length + ' 个支出日');

  const dm = {}; expenses.forEach(d => { dm[d.date] = (dm[d.date] || 0) + d.amount; });
  const maxE = Object.entries(dm).sort((a, b) => b[1] - a[1])[0];
  if (maxE) { setText('kpiMax', '¥' + fmtMoney(maxE[1])); setText('kpiMaxSub', maxE[0]); }

  document.querySelectorAll('.kpi-card').forEach(c => { c.classList.remove('count-anim'); void c.offsetWidth; c.classList.add('count-anim'); });
}

export function initKPICards() {
  document.querySelectorAll('.kpi-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2;
      const rx = ((e.clientY - r.top - cy) / cy) * -10;
      const ry = ((e.clientX - r.left - cx) / cx) * 10;
      card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

// ----- 月份 -----
export function renderMonthTabs(allData, currentMonth, onChange) {
  const months = [...new Set(allData.map(d => d.month))].sort();
  const c = document.getElementById('monthTabs'); if (!c) return;
  c.innerHTML = '';
  [{ val: 'all', label: '📆 全部' }, ...months.map(m => ({ val: m, label: m }))].forEach(({ val, label }) => {
    const btn = document.createElement('button');
    btn.className = 'month-tab' + (currentMonth === val ? ' active' : '');
    btn.textContent = label;
    btn.addEventListener('click', () => { c.querySelectorAll('.month-tab').forEach(b => b.classList.remove('active')); btn.classList.add('active'); onChange(val); });
    c.appendChild(btn);
  });
}

// ----- 上传（微信 + 支付宝） -----
export function initUpload(onFile) {
  const hero = document.getElementById('uploadHero');

  // 微信 xlsx
  const wxInput = document.getElementById('wechatInput');
  if (wxInput) wxInput.addEventListener('change', () => { if (wxInput.files[0]) onFile(wxInput.files[0], 'wechat'); });

  // 支付宝 csv
  const aliInput = document.getElementById('alipayInput');
  if (aliInput) aliInput.addEventListener('change', () => { if (aliInput.files[0]) onFile(aliInput.files[0], 'alipay'); });

  // 拖拽上传
  if (hero) {
    hero.addEventListener('dragover', e => { e.preventDefault(); hero.classList.add('dragover'); });
    hero.addEventListener('dragleave', () => hero.classList.remove('dragover'));
    hero.addEventListener('drop', e => {
      e.preventDefault(); hero.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (!file) return;
      // 根据扩展名判断来源
      const name = file.name.toLowerCase();
      if (name.endsWith('.csv')) onFile(file, 'alipay');
      else onFile(file, 'wechat');
    });
  }
}

export function showUploadHero() {
  setDisplay('uploadHero', '');
  setDisplay('dashboard', 'none');
  setDisplay('sourceTabs', 'none');
}

export function hideUploadHero() {
  setDisplay('uploadHero', 'none');
  setDisplay('dashboard', '');
  setDisplay('sourceTabs', '');
}

// ----- helpers -----
function setText(id, t) { const el = document.getElementById(id); if (el) el.textContent = t; }
function setDisplay(id, v) { const el = document.getElementById(id); if (el) el.style.display = v; }
function hexToRgba(h, a) { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); return `rgba(${r},${g},${b},${a})`; }
function escHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
