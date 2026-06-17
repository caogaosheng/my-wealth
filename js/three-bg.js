/* ============================================================
   My Wealth · three-bg.js — Three.js 动态渐变背景
   导出: initThreeBackground()
   ============================================================ */

let scene, camera, renderer, shapes = [], particles;
let animationId = null;

export function initThreeBackground() {
  if (typeof THREE === 'undefined') return;

  const canvas = document.getElementById('threeBg');
  if (!canvas) return;

  // ----- 场景 -----
  scene = new THREE.Scene();

  // ----- 相机 -----
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 30;

  // ----- 渲染器 -----
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // ----- 灯光 -----
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.4);
  dirLight.position.set(10, 10, 10);
  scene.add(dirLight);

  // ----- 浮动几何体 -----
  const colors = [0xf0c4ff, 0xc4e0ff, 0xffe0c4, 0xc4ffe0, 0xffc4d0, 0xd0c4ff, 0xfff0c4, 0xc4f0ff];
  const geometries = [
    new THREE.IcosahedronGeometry(3, 0),
    new THREE.TorusGeometry(2.5, 0.6, 16, 32),
    new THREE.OctahedronGeometry(2.8, 0),
    new THREE.TorusKnotGeometry(2, 0.4, 64, 16),
    new THREE.IcosahedronGeometry(2.2, 1),
    new THREE.SphereGeometry(2.6, 32, 32),
    new THREE.TetrahedronGeometry(3, 0),
    new THREE.DodecahedronGeometry(2.5, 0),
  ];

  for (let i = 0; i < 8; i++) {
    const geo = geometries[i % geometries.length];
    const mat = new THREE.MeshPhongMaterial({
      color: colors[i],
      transparent: true,
      opacity: 0.18,
      shininess: 10,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      (Math.random() - 0.5) * 40,
      (Math.random() - 0.5) * 30,
      -5 - Math.random() * 15,
    );
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    mesh.userData = {
      rotSpeed: { x: (Math.random() - 0.5) * 0.003, y: (Math.random() - 0.5) * 0.004, z: (Math.random() - 0.5) * 0.002 },
      floatSpeed: 0.3 + Math.random() * 0.5,
      floatAmp: 0.5 + Math.random() * 1.5,
      floatOffset: Math.random() * Math.PI * 2,
      baseY: mesh.position.y,
    };
    scene.add(mesh);
    shapes.push(mesh);
  }

  // ----- 粒子 -----
  const particlesGeo = new THREE.BufferGeometry();
  const count = 120;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 50;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 35;
    positions[i * 3 + 2] = -10 - Math.random() * 10;
  }
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particlesMat = new THREE.PointsMaterial({
    color: 0x0071e3, size: 0.06, transparent: true, opacity: 0.35,
  });
  particles = new THREE.Points(particlesGeo, particlesMat);
  scene.add(particles);

  // ----- 动画循环 -----
  const clock = new THREE.Clock();
  function animate() {
    animationId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    shapes.forEach(s => {
      s.rotation.x += s.userData.rotSpeed.x;
      s.rotation.y += s.userData.rotSpeed.y;
      s.rotation.z += s.userData.rotSpeed.z;
      s.position.y = s.userData.baseY + Math.sin(t * s.userData.floatSpeed + s.userData.floatOffset) * s.userData.floatAmp;
    });
    if (particles) particles.rotation.y += 0.0004;
    renderer.render(scene, camera);
  }
  animate();

  // ----- 响应式 -----
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

export function disposeThreeBg() {
  if (animationId) cancelAnimationFrame(animationId);
  if (renderer) renderer.dispose();
  if (scene) scene.clear();
  shapes.length = 0;
  particles = null;
  scene = camera = renderer = null;
}
