/* Constellation hero: every section, service, skill, project and link is a glowing light you can drag, hover and click.
   three.js is loaded lazily; if WebGL or three.js is unavailable the classic hero image is shown instead. */
(function () {
  const host = document.getElementById("cosmos");
  if (!host) return;
  const root = document.documentElement, body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fail = () => body.classList.add("no-cosmos");
  try { const t = document.createElement("canvas"); if (!(t.getContext("webgl") || t.getContext("experimental-webgl"))) return fail(); } catch (e) { return fail(); }

  let T, scene, camera, renderer, rig, group, glow, sprites = [], labels = [], lines = null, data = null, ready = false;
  let visible = true, hover = null, fly = null, zoom = null, startAt = root.classList.contains("intro-done") ? 0 : Infinity;
  let baseZ = 9, W = 1, H = 1;
  const mouse = { x: 0, y: 0, inside: false, px: 0, py: 0 }, drag = { on: false, x: 0, y: 0, moved: 0 }, vel = { x: 0, y: 0 };
  let meSprite = null, hoverLabel = null, moved = false;

  /* ---------- helpers ---------- */
  const probe = document.createElement("i"); probe.style.cssText = "position:absolute;visibility:hidden"; body.appendChild(probe);
  function cssColor(v) { probe.style.color = ""; probe.style.color = getComputedStyle(root).getPropertyValue(v).trim() || "#ff0000"; const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [255, 0, 0]; return new T.Color(m[0] / 255, m[1] / 255, m[2] / 255); }
  const isDark = () => root.dataset.theme !== "light";
  function rng(seed) { let a = 0; for (let i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  /* ---------- load three.js ---------- */
  function loadThree() {
    if (window.THREE) return init();
    const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"; s.async = true;
    s.onload = () => window.THREE ? init() : fail(); s.onerror = fail; document.head.appendChild(s);
  }
  (window.requestIdleCallback || (f => setTimeout(f, 400)))(loadThree, { timeout: 1500 });

  function init() {
    T = window.THREE;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch (e) { return fail(); }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true"); host.insertBefore(renderer.domElement, host.firstChild);
    scene = new T.Scene(); camera = new T.PerspectiveCamera(42, 1, .1, 100);
    rig = new T.Group(); group = new T.Group(); rig.add(group); scene.add(rig);
    glow = makeGlow();
    ready = true; resize(); if (data) build();
    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { threshold: 0 }).observe(host);
    window.addEventListener("themechange", recolor);
    window.addEventListener("intro-done", () => { startAt = performance.now(); });
    bind(); requestAnimationFrame(frame);
  }

  function makeGlow() {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.1, "rgba(255,255,255,.95)"); g.addColorStop(.24, "rgba(255,255,255,.38)"); g.addColorStop(.55, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  }

  /* ---------- build the constellation ---------- */
  const HUBS = [
    { id: "about", label: "About", dir: [-.85, .45, .3] }, { id: "services", label: "Services", dir: [.2, .95, -.25] },
    { id: "skills", label: "Skills", dir: [.95, .1, .35] }, { id: "projects", label: "Projects", dir: [-.2, -.9, .45] },
    { id: "contact", label: "Contact", dir: [-.8, -.55, -.45] }
  ];
  function clear() {
    sprites.forEach(s => { s.material.dispose(); }); sprites = []; while (group.children.length) group.remove(group.children[0]);
    labels.forEach(l => l.el.remove()); labels = []; if (lines) { lines.geometry.dispose(); lines.material.dispose(); lines = null; }
    if (hoverLabel) { hoverLabel.remove(); hoverLabel = null; } hover = null; meSprite = null;
  }
  function mk(o) {
    const m = new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0 });
    const s = new T.Sprite(m); s.position.copy(o.pos); s.scale.setScalar(.0001); s.userData = o; o.sprite = s; group.add(s); sprites.push(s);
    o.born = Math.min((sprites.length - 1) * 38, 1500); o.k = 0; return s;
  }
  function mkLabel(text, always) {
    const el = document.createElement("span"); el.className = "cl" + (always ? " show" : ""); el.textContent = text; host.appendChild(el); return el;
  }
  function build() {
    clear(); const d = data, v = (a, b, c) => new T.Vector3(a, b, c), links = [];
    const R1 = 2.55, nodes = [];
    const me = { type: "me", label: d.name, pos: v(0, 0, 0), size: 2.5, hub: true }; nodes.push(me);
    const hubNodes = HUBS.map(h => { const dv = v(...h.dir).normalize(); return { type: "hub", id: h.id, label: h.label, dir: dv, pos: dv.clone().multiplyScalar(R1), size: 1.15, hub: true, parent: me }; });
    nodes.push(...hubNodes);
    const kids = (hubId, list, type, size) => {
      const hub = hubNodes.find(h => h.id === hubId), r = rng(hubId + list.length);
      list.forEach((it, i) => {
        const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1), len = 1.0 + r() * .9;
        const off = v(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)).multiplyScalar(len).add(hub.dir.clone().multiplyScalar(.9 + r() * .5));
        nodes.push({ type, hubId, index: i, label: it.label, url: it.url, pos: hub.pos.clone().add(off), size, parent: hub });
      });
    };
    kids("services", (d.services || []).map(label => ({ label })), "service", .6);
    kids("skills", (d.skills || []).map(label => ({ label })), "skill", .5);
    kids("projects", (d.projects || []).map(label => ({ label })), "project", .66);
    kids("contact", (d.links || []).map(l => ({ label: l[0], url: l[1] })), "link", .56);
    // faint background stars
    const sr = rng("stars"); for (let i = 0; i < 70; i++) { const dir = v(sr() * 2 - 1, sr() * 2 - 1, sr() * 2 - 1).normalize().multiplyScalar(4.5 + sr() * 4); nodes.push({ type: "star", pos: dir, size: .16 + sr() * .16 }); }
    nodes.forEach(n => { n.sprite = null; mk(n); });
    const pts = []; nodes.forEach(n => { if (n.parent) pts.push(n.parent.pos.x, n.parent.pos.y, n.parent.pos.z, n.pos.x, n.pos.y, n.pos.z); });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    lines = new T.LineSegments(g, new T.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); group.add(lines);
    nodes.forEach(n => { if (n.hub) labels.push({ n, el: mkLabel(n.label, true) }); });
    hoverLabel = mkLabel("", false); hoverLabel.classList.add("hov");
    meSprite = me.sprite; recolor(); loadMe();
  }
  function recolor() {
    if (!ready) return; const dark = isDark(), a = cssColor("--c3"), b = cssColor(dark ? "--c2" : "--c3"), ln = cssColor(dark ? "--c2" : "--c4");
    const blend = dark ? T.AdditiveBlending : T.NormalBlending;
    sprites.forEach(s => { const o = s.userData; s.material.blending = blend; s.material.needsUpdate = true;
      if (o.photo === s) return;
      s.material.color.copy(o.type === "star" ? (dark ? new T.Color(1, 1, 1) : b) : (o.hub ? a : b)); o.base = o.type === "star" ? (dark ? .5 : .28) : (dark ? 1 : .85); });
    if (lines) { lines.material.color.copy(ln); lines.userData.base = dark ? .26 : .34; }
    loadMe();
  }
  function heroSrc() {
    const imgs = [...document.querySelectorAll(".hvis img")], vis = imgs.find(i => getComputedStyle(i).display !== "none" && i.getAttribute("src"));
    const i = vis || imgs[0]; return i && i.getAttribute("src") ? i.src : "";
  }
  let lastSrc = "";
  function loadMe() {
    if (!meSprite) return; const src = heroSrc(); if (!src || src === lastSrc && meSprite.userData.photo) return; lastSrc = src;
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
        x.save(); x.beginPath(); x.arc(128, 128, 118, 0, Math.PI * 2); x.clip();
        const s = Math.max(256 / img.width, 256 / img.height) * 1.05, w = img.width * s, h = img.height * s; x.drawImage(img, 128 - w * .62, 128 - h * .42, w, h); x.restore();
        x.lineWidth = 6; x.strokeStyle = "rgba(255,255,255,.55)"; x.beginPath(); x.arc(128, 128, 120, 0, Math.PI * 2); x.stroke();
        const photo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
        photo.position.copy(meSprite.position); photo.scale.setScalar(.0001); photo.userData = meSprite.userData; photo.renderOrder = 2;
        if (meSprite.userData.photo) { group.remove(meSprite.userData.photo); sprites = sprites.filter(s => s !== meSprite.userData.photo); }
        meSprite.userData.photo = photo; group.add(photo); sprites.push(photo);
      } catch (e) { /* tainted canvas: keep the plain glow */ }
    };
    img.src = src;
  }

  /* ---------- layout, input ---------- */
  function resize() {
    if (!ready) return; const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H; baseZ = W < 760 ? 10.5 : 9;
    if (W >= 900) { rig.position.set(2.7, -.1, 0); rig.scale.setScalar(1); } else { rig.position.set(0, W < 760 ? -2.4 : -1.4, 0); rig.scale.setScalar(W < 760 ? .8 : .9); }
    camera.position.z = baseZ; camera.updateProjectionMatrix();
  }
  function bind() {
    host.addEventListener("pointermove", e => { const r = host.getBoundingClientRect(); mouse.px = e.clientX - r.left; mouse.py = e.clientY - r.top; mouse.x = mouse.px / r.width * 2 - 1; mouse.y = -(mouse.py / r.height * 2 - 1); mouse.inside = true;
      if (drag.on) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); group.rotation.y += dx * .0068; group.rotation.x = Math.max(-.9, Math.min(.9, group.rotation.x + dy * .0045)); vel.x = dx * .0006; drag.x = e.clientX; drag.y = e.clientY; } });
    host.addEventListener("pointerleave", () => { if (!drag.on) mouse.inside = false; });
    host.addEventListener("pointerdown", e => { if (e.button > 0) return; mouse.inside = true; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0; fly = null; host.classList.add("grab");
      const r = host.getBoundingClientRect(); mouse.px = e.clientX - r.left; mouse.py = e.clientY - r.top; });
    addEventListener("pointerup", () => { if (!drag.on) return; drag.on = false; host.classList.remove("grab");
      const n = drag.moved < 6 && mouse.inside ? pick() : null; if (n) activate(n); });
    addEventListener("pointercancel", () => { drag.on = false; host.classList.remove("grab"); });
  }
  const tmp = () => new T.Vector3();
  function pick() {
    let best = null, bd = 1e9;
    sprites.forEach(s => { const o = s.userData; if (o.type === "star" || o.photo === s) return; const p = screenOf(s), rad = Math.max(16, (o.size || 1) * 11) * (W < 760 ? 1.25 : 1), d = Math.hypot(p.x - mouse.px, p.y - mouse.py);
      if (d < rad && d - p.z * 4 < bd) { bd = d - p.z * 4; best = o; } });
    return best;
  }
  function screenOf(s) { const p = tmp().setFromMatrixPosition(s.matrixWorld).project(camera); return { x: (p.x * .5 + .5) * W, y: (-p.y * .5 + .5) * H, z: p.z }; }

  function activate(n) {
    if (n.type === "star") return;
    const dir = n.pos.clone().normalize(), q1 = new T.Quaternion().setFromUnitVectors(dir.lengthSq() ? dir : new T.Vector3(0, 0, 1), new T.Vector3(0, 0, 1));
    const go = () => act(n);
    if (reduce || n.type === "me") { go(); return; }
    fly = { t0: performance.now(), dur: 620, q0: group.quaternion.clone(), q1, z0: camera.position.z, z1: baseZ - 2.2, done: go };
  }
  function act(n) {
    const sec = id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); };
    if (n.type === "me") sec("about");
    else if (n.type === "hub") sec(n.id);
    else if (n.type === "project" && window.APP) window.APP.goProject(n.index);
    else if (n.type === "service" || n.type === "skill") { sec(n.type === "service" ? "services" : "skills"); const c = document.querySelectorAll(n.type === "service" ? "#svc .svc" : "#skl .skill")[n.index]; if (c) { c.classList.remove("pulse"); void c.offsetWidth; c.classList.add("pulse"); } }
    else if (n.type === "link" && /^(https?:|mailto:|tel:)/i.test(n.url || "")) { if (/^mailto:|^tel:/i.test(n.url)) location.href = n.url; else window.open(n.url, "_blank", "noopener"); }
    zoom = { t0: performance.now(), dur: 900, z0: camera.position.z };
  }

  /* ---------- render loop ---------- */
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); if (!visible || document.hidden) { last = now; return; }
    const dt = Math.min(50, now - last); last = now;
    // rotation / fly
    if (fly) { const k = ease((now - fly.t0) / fly.dur); group.quaternion.slerpQuaternions(fly.q0, fly.q1, k); camera.position.z = fly.z0 + (fly.z1 - fly.z0) * k; if (k >= 1) { const f = fly; fly = null; f.done(); } }
    else {
      if (!drag.on) { if (!reduce) group.rotation.y += .0011 * dt / 16 + vel.x; vel.x *= .94; }
      if (zoom) { const k = ease((now - zoom.t0) / zoom.dur); camera.position.z = zoom.z0 + (baseZ - zoom.z0) * k; if (k >= 1) zoom = null; }
    }
    // gentle parallax
    camera.position.x += ((mouse.inside ? mouse.x * .5 : 0) - camera.position.x) * .04; camera.position.y += ((mouse.inside ? mouse.y * .35 : 0) - camera.position.y) * .04; camera.lookAt(rig.position.x * .35, rig.position.y * .35, 0);
    scene.updateMatrixWorld(true);
    hover = (mouse.inside && !fly) ? pick() : null;
 host.classList.toggle("pt", !!hover && !drag.on);
    // animate
    const dark = isDark();
    sprites.forEach(s => {
      const o = s.userData, k = ease((now - Math.max(startAt, 0) - o.born) / 700), live = isFinite(startAt) ? k : 0;
      const hv = hover === o || (o.type === "me" && hover && hover.type === "me");
      o.k += ((hv ? 1.3 : 1) - o.k) * .18 || 0; const sc = (o.size || 1) * live * (o.k || 1) * (o.type === "me" && s.material.map && s.material.map !== glow ? .58 : 1) * (o.type === "star" ? 1 : 1);
      s.scale.setScalar(Math.max(.0001, sc)); s.material.opacity = live * (o.base == null ? 1 : o.base) * (hv ? 1 : (o.type === "star" ? 1 : .92));
      if (s.userData.photo === s) s.material.opacity = live;
    });
    if (lines) lines.material.opacity = ((lines.userData.base || .25) * ease((now - Math.max(startAt, 0) - 300) / 900)) * (isFinite(startAt) ? 1 : 0);
    // labels
    labels.forEach(l => { const p = screenOf(l.n.sprite); const on = p.x > -40 && p.x < W + 40 && p.y > -20 && p.y < H + 20; l.el.style.opacity = isFinite(startAt) && on ? (l.n.type === "me" ? 1 : .9) : 0; l.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,${l.n.type === "me" ? (W < 760 ? 70 : 92) : 24}px)`; });
    if (hoverLabel) { if (hover && hover.type !== "me" && !hover.hub) { const p = screenOf(hover.sprite); hoverLabel.textContent = hover.label; hoverLabel.style.opacity = 1; hoverLabel.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,${(hover.size || 1) * 14 + 12}px)`; } else hoverLabel.style.opacity = 0; }
    renderer.render(scene, camera);
  }

  window.COSMOS = { update(d) { data = d; if (ready) build(); }, recolor };
})();
