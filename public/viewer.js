import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const EYE = 1650;
const TYPES = ['wall', 'partition', 'column', 'beam', 'slab', 'door', 'window', 'furniture', 'duct', 'pipe', 'conduit', 'sprinkler'];
const COLOR = {
  wall: 0xe2e8f0, partition: 0xcbd5e1, column: 0x94a3b8, beam: 0x64748b, slab: 0x1e293b,
  door: 0xb45309, window: 0x0369a1, furniture: 0x475569,
  duct: 0x1d4ed8, pipe: 0xbe123c, conduit: 0xa16207, sprinkler: 0x0e7490
};

export function mount(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 120000, 320000);

  const camera = new THREE.PerspectiveCamera(52, 1, 10, 600000);
  camera.position.set(40000, 34000, 52000);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2.04;
  controls.minDistance = 2000;
  controls.maxDistance = 260000;

  // B-23: the plate must be drivable without a mouse, and a visitor who has
  // asked the OS for less motion must not be flown through the model.
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function orbit(dTheta, dPhi) {
    const offset = camera.position.clone().sub(controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += dTheta;
    spherical.phi = Math.max(0.15, Math.min(Math.PI / 2.04, spherical.phi + dPhi));
    camera.position.copy(controls.target).add(offset.setFromSpherical(spherical));
    camera.lookAt(controls.target);
  }

  const KEY_STEP = 0.12;
  function onKeydown(event) {
    if (!controls.enabled) return;
    let moved = true;
    switch (event.key) {
      case 'ArrowLeft': orbit(-KEY_STEP, 0); break;
      case 'ArrowRight': orbit(KEY_STEP, 0); break;
      case 'ArrowUp': orbit(0, -KEY_STEP); break;
      case 'ArrowDown': orbit(0, KEY_STEP); break;
      default: moved = false;
    }
    if (!moved) return;
    event.preventDefault();
    controls.update();
  }
  window.addEventListener('keydown', onKeydown);

  scene.add(new THREE.HemisphereLight(0xbfdbfe, 0x0f172a, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(30000, 60000, 24000);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -60000; sc.right = 60000; sc.top = 60000; sc.bottom = -60000; sc.far = 200000;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400000, 400000),
    new THREE.MeshStandardMaterial({ color: 0x111c30, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -10;
  ground.receiveShadow = true;
  scene.add(ground);

  const world = new THREE.Group();
  scene.add(world);

  const groups = new Map(TYPES.map((t) => [t, new THREE.Group()]));
  const clashGroup = new THREE.Group();
  const pathGroup = new THREE.Group();
  for (const g of groups.values()) world.add(g);
  world.add(clashGroup, pathGroup);

  const materials = new Map(TYPES.map((t) => [t, new THREE.MeshStandardMaterial({
    color: COLOR[t],
    roughness: t === 'slab' ? 0.95 : 0.7,
    metalness: 0.05,
    transparent: t === 'window',
    opacity: t === 'window' ? 0.45 : 1
  })]));

  const disposables = [];
  const track = (obj) => { disposables.push(obj); return obj; };

  function meshFor(e) {
    const { w, d, h } = e.aabb;
    const geo = track(new THREE.BoxGeometry(Math.max(w, 8), Math.max(h, 8), Math.max(d, 8)));
    const mat = materials.get(e.type) || materials.get('furniture');
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(e.aabb.x + w / 2, e.aabb.z + h / 2, e.aabb.y + d / 2);
    mesh.castShadow = e.type !== 'slab';
    mesh.receiveShadow = true;
    mesh.userData = { id: e.id, type: e.type, discipline: e.discipline };
    return mesh;
  }

  function clear(group) {
    for (const child of [...group.children]) {
      group.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material && child.material !== materials.get(child.userData.type)) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }
  }

  let bbox = null;

  function setModel(model) {
    for (const g of groups.values()) clear(g);
    clear(clashGroup);
    clear(pathGroup);
    pathGroup.add(new THREE.Group());

    bbox = new THREE.Box3();
    const v = new THREE.Vector3();

    for (const e of model.elements) {
      const group = groups.get(e.type);
      if (!group) continue;
      group.add(meshFor(e));
      const { x, y, z, w, d, h } = e.aabb;
      bbox.expandByPoint(v.set(x, z, y));
      bbox.expandByPoint(v.set(x + w, z + h, y + d));
    }

    for (const c of model.clashes || []) {
      const dot = new THREE.Mesh(
        track(new THREE.SphereGeometry(240, 12, 12)),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      dot.position.set(c.at.x, c.at.z, c.at.y);
      clashGroup.add(dot);
    }

    if (!bbox.isEmpty()) {
      const size = bbox.getSize(new THREE.Vector3());
      const mid = bbox.getCenter(new THREE.Vector3());
      controls.target.copy(mid);
      camera.position.set(mid.x + size.x * 0.7, mid.y + size.z * 2.4, mid.z + size.z * 2.6);
      controls.update();
    }

    buildPath(model);
  }

  function addElements(batch) {
    for (const e of batch) {
      const group = groups.get(e.type);
      if (!group) continue;
      group.add(meshFor(e));
    }
  }

  function clearModel() {
    for (const g of groups.values()) clear(g);
    clear(clashGroup);
    clear(pathGroup);
    delete pathGroup.userData.curve;
    bbox = null;
  }

  function buildPath(model) {
    clear(pathGroup);
    const route = (model.plan?.rooms || [])
      .filter((r) => r.program === 'circulation' && r.poly?.length)
      .map((r) => ({
        x: r.poly.reduce((s, p) => s + p.x, 0) / r.poly.length,
        y: r.poly.reduce((s, p) => s + p.y, 0) / r.poly.length
      }))
      .sort((a, b) => a.x - b.x);

    const pts = route.length >= 2
      ? route.map((p) => new THREE.Vector3(p.x, EYE, p.y))
      : bbox && !bbox.isEmpty()
        ? (() => {
            const s = bbox.getSize(new THREE.Vector3());
            const m = bbox.getCenter(new THREE.Vector3());
            return [
              new THREE.Vector3(m.x - s.x * 0.42, EYE, m.z),
              new THREE.Vector3(m.x, EYE, m.z + s.z * 0.2),
              new THREE.Vector3(m.x + s.x * 0.42, EYE, m.z)
            ];
          })()
        : [];

    if (pts.length < 2) return;

    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    const line = new THREE.Line(
      track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(160))),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
    );
    pathGroup.add(line);

    pathGroup.userData.curve = curve;
  }

  const clock = new THREE.Clock();
  let pathT = null;
  let pathSeconds = 20;

  function playPath(seconds = 20) {
    const curve = pathGroup.userData.curve;
    if (!curve) return false;
    if (reducedMotion) return false;
    pathSeconds = seconds;
    pathT = 0;
    controls.enabled = false;
    return true;
  }

  function stopPath() {
    pathT = null;
    controls.enabled = true;
    controls.target.copy(camera.position.clone().add(new THREE.Vector3(0, 0, -4000)));
    controls.update();
  }

  function stepPath(dt) {
    if (pathT === null) return;
    const curve = pathGroup.userData.curve;
    pathT += dt / pathSeconds;
    if (pathT >= 1) { pathT = 1; }

    const p = curve.getPointAt(pathT);
    const ahead = curve.getPointAt(Math.min(pathT + 0.015, 1));
    camera.position.lerp(p, 0.28);
    camera.lookAt(ahead.x, ahead.y, ahead.z);

    if (pathT >= 1) stopPath();
  }

  function setLayers(visible) {
    for (const [type, group] of groups) {
      group.visible = visible[type] !== false;
    }
  }

  function setClashes(on) { clashGroup.visible = on; }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let raf = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = clock.getDelta();
    if (pathT === null) controls.update();
    else stepPath(dt);
    renderer.render(scene, camera);
  }
  loop();

  function dispose() {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener('keydown', onKeydown);
    controls.dispose();
    for (const g of groups.values()) clear(g);
    clear(clashGroup);
    clear(pathGroup);
    for (const m of materials.values()) m.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  return { setModel, addElements, setLayers, setClashes, playPath, stopPath, clearModel, dispose };
}
