/* ============================================================
   My Wealth · effects.js — 5 个特效方案实现
   ============================================================ */

let currentEffect = 0;
let effectState = {};
const APP = document.querySelector('.app');

// ============================================================
// 公开 API
// ============================================================

export function getCurrentEffect() { return currentEffect; }

export function setEffect(id) {
  // 清理旧特效
  disableEffect(currentEffect);
  // 启用新特效
  currentEffect = id;
  enableEffect(id);
}

export function initEffects() {
  // 默认无特效
  document.querySelectorAll('.fx-option input[type=radio]').forEach(radio => {
    radio.addEventListener('change', () => {
      document.querySelectorAll('.fx-option').forEach(l => l.classList.remove('active'));
      radio.closest('.fx-option').classList.add('active');
      setEffect(Number(radio.value));
    });
  });
}

export function cleanupAllEffects() {
  for (let i = 0; i <= 5; i++) disableEffect(i);
  currentEffect = 0;
}

// ============================================================
// 特效实现
// ============================================================

function enableEffect(id) {
  switch (id) {
    case 0: break; // 默认无特效
    case 1: enableParticleTransition(); break;
    case 2: enable3DBall(); break;
    case 3: enableCursorGlow(); break;
    case 4: enableGlassParallax(); break;
    case 5: enableRipple(); break;
  }
}

function disableEffect(id) {
  switch (id) {
    case 0: break;
    case 1: disableParticleTransition(); break;
    case 2: disable3DBall(); break;
    case 3: disableCursorGlow(); break;
    case 4: disableGlassParallax(); break;
    case 5: disableRipple(); break;
  }
}

// ============================================================
// 方案1: 粒子过渡动画
// ============================================================
function enableParticleTransition() {
  const canvas = document.getElementById('particleCanvas');
  canvas.style.display = 'block';
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  effectState.p1 = { canvas, ctx, particles: [], running: false };
  window.addEventListener('resize', effectState.p1._onResize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}

function disableParticleTransition() {
  const s = effectState.p1;
  if (!s) return;
  s.canvas.style.display = 'none';
  s.running = false;
  s.particles.length = 0;
  if (s._onResize) window.removeEventListener('resize', s._onResize);
  effectState.p1 = null;
}

export function playParticleTransition(callback) {
  const s = effectState.p1;
  if (!s) { callback?.(); return; }
  s.running = true;
  const { ctx, canvas } = s;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  s.particles = [];
  const count = 80;
  for (let i = 0; i < count; i++) {
    s.particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 12,
      size: 2 + Math.random() * 6,
      life: 0.5 + Math.random() * 0.8,
      maxLife: 0.5 + Math.random() * 0.8,
    });
  }
  let start = performance.now();
  const dur = 600;
  function frame(now) {
    const t = (now - start) / dur;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of s.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.016;
      if (p.life > 0) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,113,227,${0.3 * p.life / p.maxLife})`;
        ctx.fill();
      }
    }
    if (t < 1) requestAnimationFrame(frame);
    else { s.running = false; callback?.(); }
  }
  requestAnimationFrame(frame);
}

// ============================================================
// 方案2: 3D 数据球体
// ============================================================
function enable3DBall() {
  // 延迟初始化，在打开 overlay 时调用 render3DBall()
}

function disable3DBall() {
  if (effectState.p2) {
    if (effectState.p2.animationId) cancelAnimationFrame(effectState.p2.animationId);
    if (effectState.p2.renderer) effectState.p2.renderer.dispose();
    effectState.p2 = null;
  }
  const container = document.getElementById('ballContainer');
  if (container) { container.style.display = 'none'; container.innerHTML = ''; }
}

export function render3DBall(categories) {
  if (currentEffect !== 2 || typeof THREE === 'undefined') return;

  disable3DBall(); // 清理旧实例
  const container = document.getElementById('ballContainer');
  const chartBox = document.getElementById('overlayChart');
  if (!container) return;
  container.style.display = 'block';
  if (chartBox) chartBox.style.display = 'none';

  const w = container.clientWidth || 500;
  const h = container.clientHeight || 400;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf8f9fc);
  const camera = new THREE.PerspectiveCamera(50, w / (h || 1), 0.1, 100);
  camera.position.z = 18;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(w, h);
  container.appendChild(renderer.domElement);

  // 球体框架
  const sphereGeo = new THREE.SphereGeometry(6, 48, 48);
  const sphereMat = new THREE.MeshPhongMaterial({
    color: 0x0071e3, transparent: true, opacity: 0.08, wireframe: true,
  });
  const sphere = new THREE.Mesh(sphereGeo, sphereMat);
  scene.add(sphere);

  // 分类节点
  const entries = Object.entries(categories).filter(([, v]) => v > 0);
  const colors = ['#ff3b30', '#ff9500', '#007aff', '#af52de', '#34c759', '#ff2d55', '#5856d6', '#ff6b35', '#8e8e93', '#ff9500'];
  const nodes = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  entries.forEach(([name, value], i) => {
    const y = 1 - (i / (entries.length - 1 || 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = phi * i;
    const x = Math.cos(theta) * radius * 6.5;
    const z = Math.sin(theta) * radius * 6.5;
    const yPos = y * 6.5;
    const size = 0.3 + (value / (entries[0]?.[1] || 1)) * 0.7;
    const geo = new THREE.SphereGeometry(size, 16, 16);
    const mat = new THREE.MeshPhongMaterial({ color: colors[i % colors.length], emissive: colors[i % colors.length], emissiveIntensity: 0.3, transparent: true, opacity: 0.9 });
    const node = new THREE.Mesh(geo, mat);
    node.position.set(x, yPos, z);
    node.userData = { name, value, basePos: { x, y: yPos, z } };
    scene.add(node);
    nodes.push(node);
  });

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const light = new THREE.DirectionalLight(0xffffff, 0.6);
  light.position.set(10, 10, 10);
  scene.add(light);

  // 动画循环
  let rotY = 0;
  function animate() {
    effectState.p2.animationId = requestAnimationFrame(animate);
    rotY += 0.005;
    sphere.rotation.y = rotY;
    nodes.forEach(n => {
      n.rotation.y = rotY;
      n.position.y = n.userData.basePos.y + Math.sin(rotY * 2 + n.userData.basePos.x) * 0.3;
    });
    renderer.render(scene, camera);
  }
  effectState.p2 = { renderer, scene, camera, animationId: null, nodes };
  animate();

  // resize
  new ResizeObserver(() => {
    const w2 = container.clientWidth || 500;
    const h2 = container.clientHeight || 400;
    renderer.setSize(w2, h2);
    camera.aspect = w2 / (h2 || 1);
    camera.updateProjectionMatrix();
  }).observe(container);
}

export function hide3DBallChart() {
  const chartBox = document.getElementById('overlayChart');
  const ball = document.getElementById('ballContainer');
  if (chartBox) chartBox.style.display = '';
  if (ball) ball.style.display = 'none';
}

// ============================================================
// 方案3: 光标跟踪光晕
// ============================================================
function enableCursorGlow() {
  function onMove(e) {
    document.querySelectorAll('.kpi-card, .module-tab, .month-tab, .header-glass, .preview-area').forEach(el => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      el.style.setProperty('--mx', x + '%');
      el.style.setProperty('--my', y + '%');
      el.style.setProperty('--glow-opacity', '0.5');
    });
  }
  function onLeave() {
    document.querySelectorAll('.kpi-card, .module-tab, .month-tab, .header-glass, .preview-area').forEach(el => {
      el.style.setProperty('--glow-opacity', '0');
    });
  }
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseleave', onLeave);
  effectState.p3 = { onMove, onLeave };
}

function disableCursorGlow() {
  const s = effectState.p3;
  if (!s) return;
  document.removeEventListener('mousemove', s.onMove);
  document.removeEventListener('mouseleave', s.onLeave);
  effectState.p3 = null;
}

// ============================================================
// 方案4: 玻璃视差
// ============================================================
function enableGlassParallax() {
  if (!APP) return;
  APP.classList.add('parallax-scene');
  const els = [
    { sel: '.header-glass', cls: 'parallax-near' },
    { sel: '.kpi-grid', cls: 'parallax-near' },
    { sel: '.month-tabs', cls: 'parallax-mid' },
    { sel: '.module-nav', cls: 'parallax-mid' },
    { sel: '.preview-area', cls: 'parallax-deep' },
  ];
  els.forEach(({ sel, cls }) => {
    const el = document.querySelector(sel);
    if (el) el.classList.add(cls);
  });
  effectState.p4 = { els };
}

function disableGlassParallax() {
  const s = effectState.p4;
  if (!s) return;
  if (APP) APP.classList.remove('parallax-scene');
  s.els?.forEach(({ sel, cls }) => {
    const el = document.querySelector(sel);
    if (el) el.classList.remove(cls);
  });
  effectState.p4 = null;
}

// ============================================================
// 方案5: 波纹反馈
// ============================================================
function enableRipple() {
  function onClick(e) {
    const btn = e.target.closest('button, .module-tab, .month-tab, .fx-option');
    if (!btn) return;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.style.position = btn.style.position || 'relative';
    btn.style.overflow = 'hidden';
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }
  document.addEventListener('click', onClick);
  effectState.p5 = { onClick };
}

function disableRipple() {
  const s = effectState.p5;
  if (!s) return;
  document.removeEventListener('click', s.onClick);
  effectState.p5 = null;
}
