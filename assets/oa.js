/* OA-Tech — scroll engine and WebGL board viewers.
   Loaded once per page; every page calls only what it needs. */
(function () {
  /* Another bundle on the page defines its own, much older THREE global, and
     load order is not guaranteed. So we load three and its example loaders
     ourselves and keep a private reference to the instance they attached to. */
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.128.0/';
  let OA_T = null, booting = null;
  const T = () => OA_T;

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('failed: ' + src));
      document.head.appendChild(s);
    });
  }

  function boot() {
    if (booting) return booting;
    booting = (async () => {
      if (!(window.THREE && window.THREE.REVISION === '128')) await loadScript(CDN + 'build/three.min.js');
      const core = window.THREE;
      await loadScript(CDN + 'examples/js/controls/OrbitControls.js');
      await loadScript(CDN + 'examples/js/loaders/GLTFLoader.js');
      OA_T = [window.THREE, core].find(t => t && t.GLTFLoader) || core;
      window.THREE = OA_T;
      return OA_T;
    })().catch(e => { console.error('three.js could not be loaded', e); return null; });
    return booting;
  }

  /* Rect-based visibility. IntersectionObserver is unreliable inside nested
     preview frames (it reports a null root), so everything here measures. */
  function inView(el, margin) {
    const r = el.getBoundingClientRect();
    const h = window.innerHeight || document.documentElement.clientHeight || 0;
    const m = margin || 0;
    return r.bottom > -m && r.top < h + m && r.width > 0;
  }

  /* One shared ticker: scroll, resize, and a slow poll for layout settling. */
  const watchers = [];
  let last = 0, pending = 0;
  function pump() {
    last = Date.now();
    if (pending) { clearTimeout(pending); pending = 0; }
    for (let i = 0; i < watchers.length; i++) watchers[i]();
  }
  /* Throttle by timestamp, never by a latch: a dropped rAF (hidden or
     throttled frame) must not be able to switch the engine off for good. */
  function schedule() {
    const since = Date.now() - last;
    if (since >= 16) { pump(); return; }
    if (!pending) pending = setTimeout(pump, 16 - since);
  }
  function watch(fn) { watchers.push(fn); fn(); }

  /* rAF where available, with a timer fallback so a throttled frame still draws. */
  function nextFrame(fn) {
    let done = false;
    const go = () => { if (done) return; done = true; fn(); };
    requestAnimationFrame(go);
    setTimeout(go, 60);
  }
  addEventListener('scroll', schedule, { passive: true });
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  addEventListener('resize', schedule);
  setInterval(pump, 250);

  /* Reveal-on-scroll for [data-reveal] elements. */
  function reveals() {
    const fresh = [...document.querySelectorAll('[data-reveal]:not([data-rv-seen])')];
    if (!fresh.length) return;
    fresh.forEach(e => e.setAttribute('data-rv-seen', ''));
    let pending = fresh;
    watch(() => {
      if (!pending.length) return;
      const h = window.innerHeight || 0;
      pending = pending.filter(el => {
        if (el.getBoundingClientRect().top < h * 0.94) { el.classList.add('in'); return false; }
        return true;
      });
    });
  }

  /* Call back with the index of whichever element sits nearest the viewport centre. */
  function nearest(els, cb) {
    let cur = -1;
    watch(() => {
      const mid = (window.innerHeight || 0) / 2;
      let best = 0, bestD = Infinity;
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best !== cur) { cur = best; cb(best); }
    });
  }

  /* Document-scroll progress through a pinned section. fn(p) with p in 0..1. */
  function pin(id, fn) {
    const el = document.getElementById(id);
    if (!el || el._oaPin) return;
    el._oaPin = true;
    watch(() => {
      const span = el.offsetHeight - window.innerHeight;
      const top = el.getBoundingClientRect().top;
      fn(span > 0 ? Math.max(0, Math.min(1, -top / span)) : 0);
    });
  }

  /* Shared scene rig: warm key, cool fill, contact shadow on a catcher plane. */
  function rig(cv, wrap, fov) {
    const t = T();
    const renderer = new t.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = t.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = t.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;

    const scene = new t.Scene();
    const camera = new t.PerspectiveCamera(fov, 1, 0.1, 100);
    scene.add(new t.HemisphereLight(0xfffaf2, 0x9b9797, 0.72));
    const key = new t.DirectionalLight(0xfff6e8, 1.12);
    key.position.set(2.6, 4.6, 2.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 16;
    key.shadow.camera.left = -3.4; key.shadow.camera.right = 3.4;
    key.shadow.camera.top = 3.4; key.shadow.camera.bottom = -3.4;
    key.shadow.radius = 3;
    scene.add(key);
    const fill = new t.DirectionalLight(0xe8eaf0, 0.38);
    fill.position.set(-3, 1.4, -2.4);
    scene.add(fill);

    const floor = new t.Mesh(new t.PlaneGeometry(30, 30), new t.ShadowMaterial({ opacity: 0.14 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.35;
    floor.receiveShadow = true;
    scene.add(floor);

    const resize = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(wrap);
    return { renderer, scene, camera, floor };
  }

  /* Prepare a loaded GLB: normalise scale, find the datum board, derive a
     per-body explode vector, and hinge a rigid-flex island if one is present. */
  function prepare(root, group, cfg) {
    const t = T();
    root.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const m = o.material;
      if (m && m.isMeshStandardMaterial) { m.roughness = Math.min(0.92, m.roughness * 0.9 + 0.18); m.envMapIntensity = 0.9; }
    });

    const box = new t.Box3().setFromObject(root);
    const sz = box.getSize(new t.Vector3());
    const ctr = box.getCenter(new t.Vector3());
    const k = (cfg.span || 1.9) / Math.max(sz.x, sz.z);
    root.scale.multiplyScalar(k);
    root.position.set(-ctr.x * k, -ctr.y * k, -ctr.z * k);
    group.add(root);
    group.updateMatrixWorld(true);

    let host = root;
    while (host.children.length === 1 && host.children[0].children.length) host = host.children[0];
    const wq = host.getWorldQuaternion(new t.Quaternion()).invert();
    const ws = host.getWorldScale(new t.Vector3()).x || 1;

    const kids = host.children.slice();
    const board = kids.find(c => /^board$/i.test(c.name || ''));
    const bBox = board ? new t.Box3().setFromObject(board) : new t.Box3().setFromObject(root);
    const bMid = (bBox.min.y + bBox.max.y) / 2;

    const items = [];
    for (const c of kids) {
      if (c === board) continue;
      const cb = new t.Box3().setFromObject(c);
      if (cb.isEmpty() || !isFinite(cb.min.y)) continue;
      items.push({ obj: c, box: cb, ctr: cb.getCenter(new t.Vector3()) });
    }

    // A rigid-flex board is exported unfolded: two rigid islands with a gap
    // where the flex bridge runs. Find that gap and hinge the far island on it.
    let pivot = null, folded = 0;
    if (cfg.fold && items.length > 8) {
      const zs = items.map(i => i.ctr.z).sort((a, b) => a - b);
      let gap = 0, hinge = 0;
      for (let i = 1; i < zs.length; i++) {
        const d = zs[i] - zs[i - 1];
        if (d > gap) { gap = d; hinge = (zs[i] + zs[i - 1]) / 2; }
      }
      if (gap > (zs[zs.length - 1] - zs[0]) * 0.14) {
        const fold = items.filter(i => i.ctr.z < hinge);
        if (board) for (const m of board.children.slice()) {
          const mb = new t.Box3().setFromObject(m);
          if (!mb.isEmpty() && mb.max.z < hinge) fold.push({ obj: m, box: mb, ctr: mb.getCenter(new t.Vector3()) });
        }
        let deckTop = bBox.max.y;
        items.forEach(i => { if (i.ctr.z >= hinge) deckTop = Math.max(deckTop, i.box.max.y); });
        pivot = new t.Group();
        pivot.position.set(0, deckTop, hinge);
        pivot._home = pivot.position.clone();
        group.add(pivot);
        group.updateMatrixWorld(true);
        fold.forEach(f => pivot.attach(f.obj));
        group.updateMatrixWorld(true);
        folded = fold.length;
      }
    }

    let reach = 0.001;
    items.forEach(i => {
      i.d = Math.max(Math.abs(i.box.max.y - bMid), Math.abs(i.box.min.y - bMid));
      reach = Math.max(reach, i.d);
    });
    const parts = [];
    for (const i of items) {
      const fan = new t.Vector3(i.ctr.x, 0, i.ctr.z);
      if (fan.lengthSq() > 1e-6) fan.normalize(); else fan.set(0, 0, 0);
      const side = i.ctr.y >= bMid ? 1 : -1;
      const v = new t.Vector3(fan.x * 0.3, side * (0.34 + 0.95 * Math.pow(i.d / reach, 0.7)), fan.z * 0.3);
      const p = i.obj.parent;
      const pq = p ? p.getWorldQuaternion(new t.Quaternion()).invert() : wq;
      const ps = p ? (p.getWorldScale(new t.Vector3()).x || 1) : ws;
      parts.push({ obj: i.obj, home: i.obj.position.clone(), vec: v.applyQuaternion(pq).divideScalar(ps) });
    }
    return { parts, pivot, folded };
  }

  function load(cfg, group, onDone) {
    const el = document.getElementById(cfg.loader);
    new (T().GLTFLoader)().load(cfg.url, gltf => {
      const out = prepare(gltf.scene, group, cfg);
      onDone(out);
      if (cfg.onReady) cfg.onReady(out.parts.length, out.folded);
      if (el) { el.style.transition = 'opacity .5s'; el.style.opacity = '0'; setTimeout(() => { el.style.display = 'none'; }, 520); }
    }, ev => {
      if (el && ev.total) el.textContent = 'Loading geometry ' + Math.round(ev.loaded / ev.total * 100) + '%';
    }, err => {
      if (el) el.textContent = 'Geometry could not be loaded';
      console.error(err);
    });
  }

  /* Scroll-driven stage. Returns { set({rx,ry,sep,open,dist}) }.
     Loads lazily on approach and renders only while on screen. */
  function stage(cfg) {
    if (!T() || !T().GLTFLoader) return null;
    const cv = document.getElementById(cfg.canvas);
    const wrap = document.getElementById(cfg.wrap);
    if (!cv || !wrap) return null;
    if (cv._api) return cv._api;

    const { renderer, scene, camera } = rig(cv, wrap, cfg.fov || 32);
    const group = new (T().Group)();
    scene.add(group);

    let parts = [], pivot = null, ready = false;
    const want = { rx: 1.0, ry: 0, sep: 0, open: 0, dist: 4.6 };
    const at = Object.assign({}, want);

    let visible = false, started = false;
    const begin = () => { if (!started) { started = true; load(cfg, group, o => { parts = o.parts; pivot = o.pivot; ready = true; renderer.shadowMap.needsUpdate = true; }); } };
    watch(() => { visible = inView(wrap, 200); if (inView(wrap, 700)) begin(); });

    const loop = () => {
      nextFrame(loop);
      if (!visible) return;
      let moved = false;
      for (const k of ['rx', 'ry', 'sep', 'open', 'dist']) {
        const d = want[k] - at[k];
        if (Math.abs(d) > 0.0004) { at[k] += d * 0.16; moved = true; }
      }
      if (moved) cv._settle = 3; else if (cv._settle > 0) { cv._settle--; moved = true; }
      if (moved || !cv._painted) {
        group.rotation.x = at.rx;
        group.rotation.y = at.ry;
        camera.position.set(0, at.dist * 0.16, at.dist);
        camera.lookAt(0, 0, 0);
        if (ready) {
          for (const p of parts) p.obj.position.set(p.home.x + p.vec.x * at.sep, p.home.y + p.vec.y * at.sep, p.home.z + p.vec.z * at.sep);
          if (pivot) {
            pivot.rotation.x = at.open * (cfg.openAngle || 1.92);
            pivot.position.y = pivot._home.y + at.open * 0.03;
          }
          renderer.shadowMap.needsUpdate = true;
        }
        cv._painted = true;
      }
      renderer.render(scene, camera);
    };
    loop();
    cv._api = { set(n) { Object.assign(want, n); } };
    return cv._api;
  }

  /* Opt-in inspector: drag to orbit, separation slider, view snaps. */
  function inspect(cfg) {
    if (!T() || !T().OrbitControls || !T().GLTFLoader) return null;
    const cv = document.getElementById(cfg.canvas);
    const wrap = document.getElementById(cfg.wrap);
    if (!cv || !wrap || cv._insp) return null;
    cv._insp = true;

    const { renderer, scene, camera, floor } = rig(cv, wrap, 34);
    floor.position.y = -0.9;
    camera.position.set(3.7, 3.1, 4.4);

    const controls = new (T().OrbitControls)(camera, cv);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 13;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;

    const group = new (T().Group)();
    group.position.y = -0.1;
    scene.add(group);

    let parts = [], ready = false;
    load(cfg, group, o => {
      parts = o.parts; ready = true;
      renderer.shadowMap.needsUpdate = true;
      const c = document.getElementById(cfg.count);
      if (c) c.textContent = parts.length + ' bodies';
    });

    const sep = document.getElementById(cfg.slider);
    const sepv = document.getElementById(cfg.sliderValue);
    const spin = document.getElementById(cfg.spin);
    const azi = document.getElementById(cfg.azimuth);
    let want = 0, at = 0;
    if (sep) sep.addEventListener('input', () => { want = +sep.value / 100; if (sepv) sepv.textContent = sep.value + '%'; });
    if (spin) spin.addEventListener('change', () => { controls.autoRotate = spin.checked; });
    const views = { top: [0.02, 5.4, 0.02], iso: [3.7, 3.1, 4.4], bottom: [0.02, -5.2, 0.6], edge: [5.6, 0.35, 0.6] };
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
      const v = views[b.dataset.view];
      if (!v) return;
      controls.autoRotate = false;
      if (spin) spin.checked = false;
      camera.position.set(v[0], v[1], v[2]);
      controls.update();
    }));

    let onScreen = true;
    watch(() => { onScreen = inView(wrap, 200); });

    const loop = () => {
      nextFrame(loop);
      if (!onScreen) return;
      if (ready && Math.abs(want - at) > 0.0005) {
        at += (want - at) * 0.11;
        for (const p of parts) p.obj.position.set(p.home.x + p.vec.x * at, p.home.y + p.vec.y * at, p.home.z + p.vec.z * at);
        renderer.shadowMap.needsUpdate = true;
      }
      controls.update();
      renderer.render(scene, camera);
      if (azi) azi.textContent = Math.round((Math.atan2(camera.position.x, camera.position.z) * 180 / Math.PI + 360) % 360) + '° azimuth';
    };
    loop();
    return true;
  }

  /* Resolve once three.js and its loaders are in place. */
  function whenReady(fn) { boot().then(t => { if (t) fn(); }); }

  window.OA = { reveals, pin, stage, inspect, whenReady, nearest, inView, watch };
})();
