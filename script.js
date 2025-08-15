// Three.js trial scene with isometric feel + smooth pan (no external assets)
(() => {
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2f4f8);

  // Isometric-style camera using Orthographic projection
  const frustumSize = 30;
  let aspect = window.innerWidth / window.innerHeight;
  const camera = new THREE.OrthographicCamera(
    (frustumSize * aspect) / -2,
    (frustumSize * aspect) / 2,
    frustumSize / 2,
    frustumSize / -2,
    0.1,
    1000
  );
  camera.position.set(30, 30, 30); // isometric-ish
  const target = new THREE.Vector3(0, 4, 0);
  camera.lookAt(target);

  // Lights (soft, lightmapped vibe without heavy compute)
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb0c4de, 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(20, 30, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Ground
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xe9edf3, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Procedural "realistic" modern building
  const group = new THREE.Group();

  // Materials
  const concrete = new THREE.MeshPhysicalMaterial({ color: 0xd6d6d6, roughness: 0.9, metalness: 0.0 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9ec3ff, roughness: 0.1, metalness: 0.0, transmission: 0.9, thickness: 0.5, transparent: true
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x333336, roughness: 0.6, metalness: 0.2 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8d6449, roughness: 0.8 });

  // Base podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(18, 1, 12), concrete);
  podium.position.set(0, 0.5, 0);
  podium.castShadow = true; podium.receiveShadow = true;
  group.add(podium);

  // Tower volumes
  const tower1 = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 6), dark);
  tower1.position.set(-2, 5.5, 0);
  tower1.castShadow = true; tower1.receiveShadow = true;
  group.add(tower1);

  const tower2 = new THREE.Mesh(new THREE.BoxGeometry(6, 7, 5), concrete);
  tower2.position.set(5, 4.5, -2);
  tower2.castShadow = true; tower2.receiveShadow = true;
  group.add(tower2);

  // Curtain wall "glass" facade in front of tower1
  const glassFacade = new THREE.Mesh(new THREE.BoxGeometry(8.2, 9.6, 0.2), glass);
  glassFacade.position.set(-2, 5.5, 3.11);
  glassFacade.castShadow = false; glassFacade.receiveShadow = false;
  group.add(glassFacade);

  // Terraces / slabs
  const slab1 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 8), concrete);
  slab1.position.set(-2, 3.2, 0);
  slab1.castShadow = true; slab1.receiveShadow = true;
  group.add(slab1);

  const slab2 = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 6), concrete);
  slab2.position.set(5, 6.1, -2);
  slab2.castShadow = true; slab2.receiveShadow = true;
  group.add(slab2);

  // Wooden fins
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3, 1.6), wood);
    fin.position.set(-5.2, 4 + (i % 2 === 0 ? 0 : 0.2), i * 1.2);
    fin.castShadow = true; fin.receiveShadow = true;
    group.add(fin);
  }

  // Planters (greenery as cylinders)
  const green = new THREE.MeshStandardMaterial({ color: 0x3c7a3b, roughness: 0.9 });
  for (let i = -3; i <= 3; i += 3) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 24), dark);
    pot.position.set(2 + i, 1, 3);
    pot.castShadow = true; pot.receiveShadow = true;
    group.add(pot);

    const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 16), green);
    foliage.position.set(2 + i, 1.9, 3);
    foliage.castShadow = true; foliage.receiveShadow = true;
    group.add(foliage);
  }

  // Simple steps
  for (let i = 0; i < 6; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(12 - i*1.2, 0.2, 2), concrete);
    step.position.set(0, 0.11 + i * 0.2, 7 - i * 0.3);
    step.castShadow = true; step.receiveShadow = true;
    group.add(step);
  }

  scene.add(group);

  // Faux "baked" shadow under building (receives)
  const shadowGeo = new THREE.PlaneGeometry(24, 18);
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.01;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  // Controls: custom minimal panning to keep isometric angle
  let isDragging = false;
  let last = { x: 0, y: 0 };
  const panSpeed = 0.02;
  const zoomSpeed = 1.1;
  function onDown(e) {
    isDragging = true;
    last.x = (e.touches ? e.touches[0].clientX : e.clientX);
    last.y = (e.touches ? e.touches[0].clientY : e.clientY);
  }
  function onMove(e) {
    if (!isDragging) return;
    const x = (e.touches ? e.touches[0].clientX : e.clientX);
    const y = (e.touches ? e.touches[0].clientY : e.clientY);
    const dx = (x - last.x) * panSpeed;
    const dy = (y - last.y) * panSpeed;
    last.x = x; last.y = y;

    // Move camera & target together to preserve angle
    const right = new THREE.Vector3().subVectors(camera.position, target).cross(new THREE.Vector3(0,1,0)).normalize();
    const up = new THREE.Vector3(0,1,0);
    const pan = new THREE.Vector3().addScaledVector(right, -dx).addScaledVector(up, dy * 0.6);

    camera.position.add(pan);
    target.add(pan);
    camera.lookAt(target);
  }
  function onUp() { isDragging = false; }

  function onWheel(e) {
    e.preventDefault();
    const delta = Math.sign(e.deltaY);
    const factor = delta > 0 ? zoomSpeed : (1/zoomSpeed);
    const dir = new THREE.Vector3().subVectors(camera.position, target).multiplyScalar(factor);
    camera.position.copy(target).add(dir);
  }

  function onDblClick() {
    camera.position.set(30, 30, 30);
    target.set(0, 4, 0);
    camera.lookAt(target);
  }

  window.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('touchstart', onDown, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('touchend', onUp);
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('dblclick', onDblClick);

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.left = - (frustumSize * aspect) / 2;
    camera.right = (frustumSize * aspect) / 2;
    camera.top = frustumSize / 2;
    camera.bottom = - frustumSize / 2;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Animation loop with subtle parallax drift (Needle-like feel)
  let t = 0;
  function animate() {
    requestAnimationFrame(animate);
    t += 0.0015;
    sun.position.x = 20 + Math.sin(t) * 5;
    sun.position.z = 10 + Math.cos(t*0.7) * 4;
    renderer.render(scene, camera);
  }
  animate();
})();
