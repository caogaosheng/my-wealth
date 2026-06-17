/* ============================================================ 
   My Wealth · ui.js — UI 交互：手风琴 / 3D 卡片 / 表格 / 上传
   ============================================================ */

import { CAT_COLORS, fmtMoney } from './parser.js';
import { initCharts, renderTrend, renderPie, renderBar, renderDaily, resizeAllCharts, disposeAll } from './charts.js';

// ============================================================
// 手风琴
// ============================================================
export function initAccordion() {
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const item = header.closest('.accordion-item');
      const body = item.querySelector('.accordion-body');
      const isOpen = item.classList.contains('open');

      if (isOpen) {
        // 关闭当前
        body.style.maxHeight = '0';
        item.classList.remove('open');
      } else {
        // 关闭其他已打开的
        document.querySelectorAll('.accordion-item.open').forEach(openItem => {
          openItem.classList.remove('open');
          openItem.querySelector('.accordion-body').style.maxHeight = '0';
        });
        // 打开当前
        item.classList.add('open');
        body.style.maxHeight = body.scrollHeight + 'px';

        // 过渡结束后缩放内部图表，使其适配新尺寸
        setTimeout(() => resizeAllCharts(), 500);
      }
    });
  });
}

// ============================================================
// KPI 卡片 3D 鼠标跟踪
// ============================================================
export function initKPICards() {
  document.querySelectorAll('.kpi-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -8;
      const rotateY = ((x - centerX) / centerX) * 8;
      card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
      card.style.setProperty('--mx', (x / rect.width * 100) + '%');
      card.style.setProperty('--my', (y / rect.height * 100) + '%');
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateY(0)';
    });
  });
}

// ============================================================
// KPI 数值渲染
// ============================================================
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
  setText('kpiNet', (totalIn - totalOut >= 0 ? '+' : '') + '¥' + fmtMoney(totalIn - totalOut));
  setText('kpiAvg', dates.length ? '¥' + fmtMoney(totalOut / dates.length) : '--');
  setText('kpiAvgSub', dates.length + ' 个支出日');

  const dailyMap = {};
  expenses.forEach(d => { dailyMap[d.date] = (dailyMap[d.date] || 0) + d.amount; });
  const maxEntry = Object.entries(dailyMap).sort((a, b) => b[1] - a[1])[0];
  if (maxEntry) {
    setText('kpiMax', '¥' + fmtMoney(maxEntry[1]));
    setText('kpiMaxSub', maxEntry[0]);
  }

  // 数字动画
  document.querySelectorAll('.kpi-card').forEach(c => {
    c.classList.remove('count-anim');
    void c.offsetWidth;
    c.classList.add('count-anim');
  });
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

// ============================================================
// 月度筛选
// ============================================================
export function renderMonthTabs(allData, currentMonth, onChange) {
  const months = [...new Set(allData.map(d => d.month))].sort();
  const container = document.getElementById('monthTabs');
  if (!container) return;
  container.innerHTML = '';

  [{ val: 'all', label: '📆 全部' }, ...months.map(m => ({ val: m, label: m }))]
    .forEach(({ val, label }) => {
      const btn = document.createElement('button');
      btn.className = 'month-tab' + (currentMonth === val ? ' active' : '');
      btn.textContent = label;
      btn.addEventListener('click', () => onChange(val));
      container.appendChild(btn);
    });
}

// ============================================================
// 明细表格
// ============================================================
let currentTab = 'out';

export function getCurrentTab() { return currentTab; }

export function renderTable(data) {
  let rows;
  if (currentTab === 'out') {
    rows = data.filter(d => d.ie === '支出');
  } else if (currentTab === 'in') {
    rows = data.filter(d => d.ie === '收入');
  } else {
    rows = [...data];
  }
  rows.sort((a, b) => b.amount - a.amount);

  setText('tabOutCount', '(' + data.filter(d => d.ie === '支出').length + ')');
  setText('tabInCount', '(' + data.filter(d => d.ie === '收入').length + ')');
  setText('tableBadge', rows.length + ' 条');

  const tbody = document.getElementById('tableBody');
  if (!tbody) return;
  tbody.innerHTML = rows.map(d => `
    <tr>
      <td>${d.date}</td>
      <td><span class="cat-badge" style="background:${hexToRgba(CAT_COLORS[d.category] || '#8e8e93', .12)};color:${CAT_COLORS[d.category] || '#8e8e93'}">${d.category}</span></td>
      <td>${escHtml(d.counterparty)}</td>
      <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escHtml(d.product)}">${escHtml(d.product)}</td>
      <td>${d.type}</td>
      <td class="${d.ie === '支出' ? 'amount-out' : 'amount-in'}" style="text-align:right">${d.ie === '支出' ? '-' : '+'}¥${d.amount.toFixed(2)}</td>
      <td>${d.method}</td>
    </tr>
  `).join('');
}

export function switchTableTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.detail-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
}

// ============================================================
// 工具函数
// ============================================================
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function escHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

// ============================================================
// 上传区交互
// ============================================================
export function initUpload(onFile) {
  const hero = document.getElementById('uploadHero');
  const input = document.getElementById('fileInput');
  if (!hero || !input) return;

  // 拖拽
  hero.addEventListener('dragover', e => { e.preventDefault(); hero.classList.add('dragover'); });
  hero.addEventListener('dragleave', () => hero.classList.remove('dragover'));
  hero.addEventListener('drop', e => { e.preventDefault(); hero.classList.remove('dragover'); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); });

  // 文件选择
  input.addEventListener('change', () => { if (input.files[0]) onFile(input.files[0]); });
}

export function showUploadHero() {
  const hero = document.getElementById('uploadHero');
  const kpi = document.getElementById('kpiGrid');
  const dash = document.getElementById('dashboard');
  if (hero) hero.style.display = '';
  if (kpi) kpi.style.display = 'none';
  if (dash) dash.style.display = 'none';
  disposeAll();
}

export function hideUploadHero() {
  const hero = document.getElementById('uploadHero');
  const kpi = document.getElementById('kpiGrid');
  const dash = document.getElementById('dashboard');
  if (hero) hero.style.display = 'none';
  if (kpi) kpi.style.display = '';
  if (dash) dash.style.display = '';
}
