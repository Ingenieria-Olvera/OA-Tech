/* OA-Tech model inspector. Drop on any page:

     <div class="mv" data-model="../assets/models/gige.glb" data-label="Mega-CAN" data-span="1.9"></div>
     <script src="../assets/model-viewer.js"></script>

   Optional: data-fold="1" (rigid-flex: adds a Fold slider that hinges the far island on the flex gap),
             data-open-angle="3.09" (radians at 100% fold), data-caption="…".
   Ported from the oa-tech.dev viewer: each body gets its own explode vector (up for parts above the
   board, down for parts below, fanned out by position), so "Explode" pulls the assembly apart cleanly. */
(function () {
  var CDN = 'https://cdn.jsdelivr.net/npm/three@0.128.0/';
  var T = null, booting = null;

  function css() {
    if (document.getElementById('mv-css')) return;
    var s = document.createElement('style'); s.id = 'mv-css';
    s.textContent = [
      '.mv{display:flex;flex-direction:column;gap:12px;margin:8px 0 0}',
      '.mv-stage{position:relative;background:#EDEAE2;border:1px solid rgba(19,15,52,.14);border-radius:22px;overflow:hidden;aspect-ratio:16/10;min-height:280px;max-height:72vh;width:100%}',
      '.mv-stage canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}',
      '.mv-stage canvas:active{cursor:grabbing}',
      '.mv-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"IBM Plex Mono",monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#6E6A75;pointer-events:none;transition:opacity .5s}',
      '.mv-hud{position:absolute;left:14px;top:12px;font-family:"IBM Plex Mono",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#6E6A75;pointer-events:none}',
      '.mv-tools{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}',
      '.mv-views{display:flex;gap:6px;flex-wrap:wrap}',
      '.mv button{font-family:"IBM Plex Mono",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#130F34;background:transparent;border:1px solid #130F34;border-radius:999px;padding:8px 13px;min-height:36px;cursor:pointer}',
      '.mv button:hover,.mv button[aria-pressed=true]{background:#130F34;color:#F5F3EE}',
      '.mv button:focus-visible,.mv input:focus-visible{outline:2px solid #130F34;outline-offset:2px}',
      '.mv-sl{display:flex;align-items:center;gap:10px;font-family:"IBM Plex Mono",monospace;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#4E4A57}',
      '.mv-sl input[type=range]{width:min(200px,40vw);accent-color:#130F34}',
      '.mv-sl output{min-width:3.2em;color:#130F34}',
      '.mv-tog{display:flex;align-items:center;gap:7px;cursor:pointer;font-family:"IBM Plex Mono",monospace;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#4E4A57}',
      '.mv input{accent-color:#130F34}',
      '.mv figcaption{font-family:"IBM Plex Mono",monospace;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#6E6A75;line-height:1.6}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error('failed: ' + src)); };
      document.head.appendChild(s);
    });
  }
  function boot() {
    if (booting) return booting;
    booting = (async function () {
      if (!(window.THREE && window.THREE.REVISION === '128')) await loadScript(CDN + 'build/three.min.js');
      await loadScript(CDN + 'examples/js/controls/OrbitControls.js');
      await loadScript(CDN + 'examples/js/loaders/GLTFLoader.js');
      await loadScript(CDN + 'examples/js/libs/meshopt_decoder.js');  // the ClearNote hero model is meshopt-compressed
      T = window.THREE; return T;
    })().catch(function (e) { console.error('three.js could not be loaded', e); return null; });
    return booting;
  }

  function inView(el, m) {
    var r = el.getBoundingClientRect(), h = window.innerHeight || 0;
    return r.bottom > -m && r.top < h + m && r.width > 0;
  }

  /* Normalise scale, find the board, give every body an explode vector, hinge a rigid-flex island. */
  function prepare(root, group, cfg) {
    root.traverse(function (o) {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      var m = o.material;
      if (m && m.isMeshStandardMaterial) { m.roughness = Math.min(0.92, m.roughness * 0.9 + 0.18); m.envMapIntensity = 0.9; }
    });
    var box = new T.Box3().setFromObject(root), sz = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
    var k = (cfg.span || 1.9) / Math.max(sz.x, sz.z);
    root.scale.multiplyScalar(k);
    root.position.set(-ctr.x * k, -ctr.y * k, -ctr.z * k);
    group.add(root); group.updateMatrixWorld(true);

    var host = root;
    while (host.children.length === 1 && host.children[0].children.length) host = host.children[0];
    var wq = host.getWorldQuaternion(new T.Quaternion()).invert();
    var ws = host.getWorldScale(new T.Vector3()).x || 1;
    var kids = host.children.slice();
    var board = kids.find(function (c) { return /^board$/i.test(c.name || ''); });
    var bBox = board ? new T.Box3().setFromObject(board) : new T.Box3().setFromObject(root);
    var bMid = (bBox.min.y + bBox.max.y) / 2;

    var items = [];
    kids.forEach(function (c) {
      if (c === board) return;
      var cb = new T.Box3().setFromObject(c);
      if (cb.isEmpty() || !isFinite(cb.min.y)) return;
      items.push({ obj: c, box: cb, ctr: cb.getCenter(new T.Vector3()) });
    });

    var pivot = null;
    if (cfg.fold && items.length > 8) {
      var zs = items.map(function (i) { return i.ctr.z; }).sort(function (a, b) { return a - b; });
      var gap = 0, hinge = 0;
      for (var i = 1; i < zs.length; i++) { var d = zs[i] - zs[i - 1]; if (d > gap) { gap = d; hinge = (zs[i] + zs[i - 1]) / 2; } }
      if (gap > (zs[zs.length - 1] - zs[0]) * 0.14) {
        var fold = items.filter(function (it) { return it.ctr.z < hinge; });
        if (board) board.children.slice().forEach(function (m) {
          var mb = new T.Box3().setFromObject(m);
          if (!mb.isEmpty() && mb.max.z < hinge) fold.push({ obj: m, box: mb, ctr: mb.getCenter(new T.Vector3()) });
        });
        var deckTop = bBox.max.y;
        items.forEach(function (it) { if (it.ctr.z >= hinge) deckTop = Math.max(deckTop, it.box.max.y); });
        pivot = new T.Group(); pivot.position.set(0, deckTop, hinge); pivot._home = pivot.position.clone();
        group.add(pivot); group.updateMatrixWorld(true);
        fold.forEach(function (f) { pivot.attach(f.obj); });
        group.updateMatrixWorld(true);
      }
    }

    var reach = 0.001;
    items.forEach(function (it) { it.d = Math.max(Math.abs(it.box.max.y - bMid), Math.abs(it.box.min.y - bMid)); reach = Math.max(reach, it.d); });
    var parts = items.map(function (it) {
      var fan = new T.Vector3(it.ctr.x, 0, it.ctr.z);
      if (fan.lengthSq() > 1e-6) fan.normalize(); else fan.set(0, 0, 0);
      var side = it.ctr.y >= bMid ? 1 : -1;
      var v = new T.Vector3(fan.x * 0.3, side * (0.34 + 0.95 * Math.pow(it.d / reach, 0.7)), fan.z * 0.3);
      var p = it.obj.parent;
      var pq = p ? p.getWorldQuaternion(new T.Quaternion()).invert() : wq;
      var ps = p ? (p.getWorldScale(new T.Vector3()).x || 1) : ws;
      return { obj: it.obj, home: it.obj.position.clone(), vec: v.applyQuaternion(pq).divideScalar(ps) };
    });
    return { parts: parts, pivot: pivot };
  }

  function build(el) {
    var url = el.getAttribute('data-model'), label = el.getAttribute('data-label') || 'Model';
    var hasFold = el.getAttribute('data-fold') === '1';
    var openAngle = parseFloat(el.getAttribute('data-open-angle') || '3.09');
    var cap = el.getAttribute('data-caption') || '';
    el.innerHTML =
      '<div class="mv-stage"><canvas aria-label="Interactive 3D model of ' + label.replace(/"/g, '') + '. Drag to rotate, scroll or pinch to zoom."></canvas>' +
      '<div class="mv-hud"></div><div class="mv-load">Loading the 3D model…</div></div>' +
      '<div class="mv-tools"><span class="mv-views" role="group" aria-label="Camera views">' +
      '<button type="button" data-v="iso">Angled</button><button type="button" data-v="top">Top</button>' +
      '<button type="button" data-v="edge">Edge</button><button type="button" data-v="bottom">Bottom</button></span>' +
      '<label class="mv-sl">Explode <input type="range" min="0" max="100" value="0" data-s="sep"><output>0%</output></label>' +
      (hasFold ? '<label class="mv-sl">Fold <input type="range" min="0" max="100" value="0" data-s="open"><output>0%</output></label>' : '') +
      '<label class="mv-tog"><input type="checkbox" data-spin checked>Auto-rotate</label></div>' +
      (cap ? '<figcaption>' + cap + '</figcaption>' : '');
    var stageEl = el.querySelector('.mv-stage'), cv = el.querySelector('canvas'), hud = el.querySelector('.mv-hud'), ld = el.querySelector('.mv-load');
    var started = false;

    function start() {
      if (started) return; started = true;
      boot().then(function (t) {
        if (!t || !t.GLTFLoader || !t.OrbitControls) { ld.textContent = 'The 3D viewer could not load here'; return; }
        var renderer;
        try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); }
        catch (e) { ld.textContent = 'This browser could not start WebGL'; return; }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputEncoding = T.sRGBEncoding;
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
        var scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
        scene.add(new T.HemisphereLight(0xfffaf2, 0x9b9797, 0.72));
        var key = new T.DirectionalLight(0xfff6e8, 1.12); key.position.set(2.6, 4.6, 2.2); key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 0.5; key.shadow.camera.far = 16;
        key.shadow.camera.left = -3.4; key.shadow.camera.right = 3.4; key.shadow.camera.top = 3.4; key.shadow.camera.bottom = -3.4; key.shadow.radius = 3;
        scene.add(key);
        var fill = new T.DirectionalLight(0xe8eaf0, 0.38); fill.position.set(-3, 1.4, -2.4); scene.add(fill);
        var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.14 }));
        floor.rotation.x = -Math.PI / 2; floor.position.y = -0.9; floor.receiveShadow = true; scene.add(floor);
        camera.position.set(3.7, 3.1, 4.4);

        function resize() {
          var w = stageEl.clientWidth, h = stageEl.clientHeight; if (!w || !h) return;
          renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
        }
        resize(); if (window.ResizeObserver) new ResizeObserver(resize).observe(stageEl); else window.addEventListener('resize', resize);

        var controls = new T.OrbitControls(camera, cv);
        controls.enableDamping = true; controls.dampingFactor = 0.07; controls.enablePan = false;
        controls.minDistance = 2.2; controls.maxDistance = 13; controls.autoRotate = true; controls.autoRotateSpeed = 0.9;
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { controls.autoRotate = false; el.querySelector('[data-spin]').checked = false; }

        var group = new T.Group(); group.position.y = -0.1; scene.add(group);
        var parts = [], pivot = null, ready = false, want = { sep: 0, open: 0 }, at = { sep: 0, open: 0 };
        var gl = new T.GLTFLoader();
        if (window.MeshoptDecoder) gl.setMeshoptDecoder(window.MeshoptDecoder);
        gl.load(url, function (g) {
          var o = prepare(g.scene, group, { span: parseFloat(el.getAttribute('data-span') || '1.9'), fold: hasFold });
          parts = o.parts; pivot = o.pivot; ready = true; renderer.shadowMap.needsUpdate = true;
          hud.textContent = label + ' · ' + parts.length + ' bodies';
          if (hasFold && !pivot) { var f = el.querySelector('[data-s=open]'); if (f) f.closest('label').style.display = 'none'; }
          ld.style.opacity = '0'; setTimeout(function () { ld.style.display = 'none'; }, 520);
        }, function (ev) { if (ev.total) ld.textContent = 'Loading the 3D model ' + Math.round(ev.loaded / ev.total * 100) + '%'; },
        function (err) { ld.textContent = 'The model could not be loaded'; console.error(err); });

        el.querySelectorAll('[data-s]').forEach(function (r) {
          r.addEventListener('input', function () { want[r.getAttribute('data-s')] = +r.value / 100; r.nextElementSibling.textContent = r.value + '%'; });
        });
        var spin = el.querySelector('[data-spin]');
        spin.addEventListener('change', function () { controls.autoRotate = spin.checked; });
        var views = { top: [0.02, 5.4, 0.02], iso: [3.7, 3.1, 4.4], bottom: [0.02, -5.2, 0.6], edge: [5.6, 0.35, 0.6] };
        el.querySelectorAll('[data-v]').forEach(function (b) {
          b.addEventListener('click', function () {
            var v = views[b.getAttribute('data-v')]; controls.autoRotate = false; spin.checked = false;
            camera.position.set(v[0], v[1], v[2]); controls.update();
          });
        });

        var on = true;
        function chk() { on = inView(stageEl, 200); }
        window.addEventListener('scroll', chk, { passive: true }); window.addEventListener('resize', chk); setInterval(chk, 1000); chk();
        (function loop() {
          requestAnimationFrame(loop);
          if (!on) return;
          if (ready) {
            var moved = false;
            ['sep', 'open'].forEach(function (k) { var d = want[k] - at[k]; if (Math.abs(d) > 0.0005) { at[k] += d * 0.11; moved = true; } });
            if (moved) {
              parts.forEach(function (p) { p.obj.position.set(p.home.x + p.vec.x * at.sep, p.home.y + p.vec.y * at.sep, p.home.z + p.vec.z * at.sep); });
              if (pivot) { pivot.rotation.x = at.open * openAngle; pivot.position.y = pivot._home.y + at.open * 0.03; }
              renderer.shadowMap.needsUpdate = true;
            }
          }
          controls.update(); renderer.render(scene, camera);
        })();
      });
    }

    function near() { if (inView(stageEl, 700)) { start(); window.removeEventListener('scroll', near); } }
    window.addEventListener('scroll', near, { passive: true }); near(); setTimeout(near, 600);
  }

  function init() { css(); document.querySelectorAll('.mv[data-model]').forEach(build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
