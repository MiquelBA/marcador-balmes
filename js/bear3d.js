/* ============================================================
   L'ós en 3D (model i animacions fets amb Tripo / Mixamo).
   Es carrega en segon pla; mentre no està llest (o si el mòbil
   no pot fer 3D) el marcador fa servir l'ós 2D.
   ============================================================ */
const MODEL_URL = 'assets/mascota.glb?v=13';

let THREE = null;
let state = 'idle';            // idle | loading | ready | failed
let loadPromise = null;
let renderer = null, scene = null, camera = null, model = null, mixer = null, clips = {}, hat = null;
let current = null;            // { action, raf, host, onFrame }

export const isReady = () => state === 'ready';
export const clipNames = () => Object.keys(clips);

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

export function load() {
  if (loadPromise) return loadPromise;
  if (!webglOK() || matchMedia('(prefers-reduced-motion: reduce)').matches) { state = 'failed'; return (loadPromise = Promise.resolve(false)); }
  state = 'loading';
  loadPromise = (async () => {
    try {
      THREE = await import('three');
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
      ]);
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(MODEL_URL);
      setup(gltf);
      state = 'ready';
      return true;
    } catch (e) {
      console.warn('Ós 3D no disponible, es fa servir el 2D', e);
      state = 'failed';
      return false;
    }
  })();
  return loadPromise;
}

function setup(gltf) {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'bear3d-canvas';

  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4a8a, 1.6));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.4); key.position.set(1.2, 2.2, 2.6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xA6D84B, 1.2); rim.position.set(-2, 1.5, -1.5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9fb4ff, .7); fill.position.set(-2, .5, 2); scene.add(fill);

  model = gltf.scene;
  model.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; } });
  scene.add(model);
  // ombra suau a terra
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; sh.scale.set(1, 0.55, 1);
  scene.add(sh);

  camera = new THREE.PerspectiveCamera(28, 600 / 700, 0.01, 50);
  camera.position.set(0, 0.52, 2.35);
  camera.lookAt(0, 0.46, 0);

  mixer = new THREE.AnimationMixer(model);
  for (const c of gltf.animations) clips[c.name] = c;

  // gorro de Pare Noel (es mostra només amb el tema de Nadal)
  let head = null;
  model.traverse((n) => { if (n.isBone && /Head$/.test(n.name) && !head) head = n; });
  if (head) {
    hat = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xD62C3A, roughness: .7 });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.26, 32, 1, true), red);
    cone.position.set(0.02, 0.15, 0); cone.rotation.z = -0.35;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.04, 16, 40), white);
    brim.rotation.x = Math.PI / 2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 16), white);
    pom.position.set(0.075, 0.27, 0);
    hat.add(cone, brim, pom);
    hat.position.set(0, 0.34, 0.02);
    hat.rotation.x = -0.12;
    hat.visible = false;
    head.add(hat);
  }
}

/* Reprodueix una animació dins d'un contenidor durant `ms` mil·lisegons.
   spec = { clip, from (s o 'rand'), speed } ; r = generador d'atzar */
export function play(host, spec, ms, r = Math.random) {
  if (state !== 'ready' || !clips[spec.clip]) return false;
  stop();
  const clip = clips[spec.clip];
  const speed = spec.speed || 1;
  const span = (ms / 1000) * speed;
  let from = spec.from ?? 0;
  if (from === 'rand') from = Math.max(0, (clip.duration - span) * r());
  mixer.stopAllAction();
  const action = mixer.clipAction(clip);
  action.reset();
  action.setLoop(THREE.LoopRepeat, Infinity);
  action.time = Math.min(from, Math.max(0, clip.duration - 0.05));
  action.play();
  if (hat) hat.visible = document.body.classList.contains('xmas');

  host.appendChild(renderer.domElement);
  const size = () => {
    const w = host.clientWidth || 300, h = host.clientHeight || 350;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  size();
  let last = performance.now();
  const t0 = last;
  const spin = spec.turn ?? ((r() - 0.5) * 0.5);   // gir lleuger per veure el volum
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    mixer.update(dt * speed);
    model.rotation.y = spin * Math.sin(((now - t0) / 1000) * 0.8);
    renderer.render(scene, camera);
    if (current) current.raf = requestAnimationFrame(tick);
  };
  current = { action, raf: requestAnimationFrame(tick), host };
  return true;
}

export function stop() {
  if (!current) return;
  cancelAnimationFrame(current.raf);
  renderer.domElement.remove();
  current = null;
}
