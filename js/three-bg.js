/* ============================================================
   My Wealth · three-bg.js — 增强 Three.js 背景
   ============================================================ */

let scene, camera, renderer, shapes = [], particles, animationId = null;

export function initThreeBackground() {
  if (typeof THREE === 'undefined') return;
  const canvas = document.getElementById('threeBg');
  if (!canvas) return;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 30;
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dir = new THREE.DirectionalLight(0xffffff, 0.6);
  dir.position.set(10, 10, 10);
  scene.add(dir);

  const colors = [0xe8b4ff, 0xb4d4ff, 0xffd4b4, 0xb4ffe0, 0xffb4c8, 0xd0b4ff, 0xfff0b4];
  const geos = [
    new THREE.IcosahedronGeometry(3.5, 0),
    new THREE.TorusGeometry(2.8, 0.7, 16, 36),
    new THREE.OctahedronGeometry(3.2, 0),
    new THREE.TorusKnotGeometry(2.2, 0.5, 80, 18),
    new THREE.IcosahedronGeometry(2.5, 1),
    new THREE.SphereGeometry(3, 36, 36),
    new THREE.DodecahedronGeometry(2.8, 0),
  ];

  for (let i = 0; i < 7; i++) {
    const mat = new THREE.MeshPhongMaterial({ color: colors[i], transparent: true, opacity: 0.22, shininess: 25 });
    const mesh = new THREE.Mesh(geos[i], mat);
    mesh.position.set((Math.random() - 0.5) * 42, (Math.random() - 0.5) * 32, -5 - Math.random() * 15);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    mesh.userData = {
      rSpeed: { x: (Math.random() - 0.5) * 0.004, y: (Math.random() - 0.5) * 0.005, z: (Math.random() - 0.5) * 0.003 },
      floatAmp: 0.6 + Math.random() * 1.8,
      floatSpeed: 0.3 + Math.random() * 0.5,
      floatOff: Math.random() * Math.PI * 2,
      baseY: mesh.position.y,
    };
    scene.add(mesh);
    shapes.push(mesh);
  }

  const pGeo = new THREE.BufferGeometry();
  const count = 150;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { pos[i * 3] = (Math.random() - 0.5) * 55; pos[i * 3 + 1] = (Math.random() - 0.5) * 38; pos[i * 3 + 2] = -12 - Math.random() * 10; }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x0071e3, size: 0.07, transparent: true, opacity: 0.4 }));
  scene.add(particles);

  const clock = new THREE.Clock();
  function animate() {
    animationId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    shapes.forEach(s => {
      s.rotation.x += s.userData.rSpeed.x;
      s.rotation.y += s.userData.rSpeed.y;
      s.rotation.z += s.userData.rSpeed.z;
      s.position.y = s.userData.baseY + Math.sin(t * s.userData.floatSpeed + s.userData.floatOff) * s.userData.floatAmp;
    });
    if (particles) particles.rotation.y += 0.0005;
    renderer.render(scene, camera);
  }
  animate();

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
  scene = camera = renderer = null;
}
