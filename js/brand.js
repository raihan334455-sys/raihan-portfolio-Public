/* Logo colour: applies --logo and (for a custom colour) redraws the favicon. */
(function () {
  const DEF = "#E53935", KEY = "rqr-logo", SRC = document.currentScript ? new URL("../assets/logo-mask.png", document.currentScript.src).href : "assets/logo-mask.png";
  const ok = c => /^#[0-9a-f]{6}$/i.test(c || "");
  const lum = h => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  let maskP = null;
  const mask = () => maskP || (maskP = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = SRC; }));
  async function draw(color, size) {
    const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d"), r = size * .22;
    x.fillStyle = lum(color) > .28 ? "#080102" : "#ffffff";
    x.beginPath(); x.moveTo(r, 0); x.arcTo(size, 0, size, size, r); x.arcTo(size, size, 0, size, r); x.arcTo(0, size, 0, 0, r); x.arcTo(0, 0, size, 0, r); x.fill();
    const t = document.createElement("canvas"); t.width = t.height = size; const tx = t.getContext("2d"), pad = size * .12;
    tx.drawImage(await mask(), pad, pad, size - 2 * pad, size - 2 * pad); tx.globalCompositeOperation = "source-in"; tx.fillStyle = color; tx.fillRect(0, 0, size, size);
    x.drawImage(t, 0, 0); return c.toDataURL("image/png");
  }
  async function setIcon(color) {
    try {
      const [a, b] = await Promise.all([draw(color, 64), draw(color, 180)]);
      document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(l => l.remove());
      const add = (rel, href, sz) => { const l = document.createElement("link"); l.rel = rel; l.href = href; if (sz) l.sizes = sz; document.head.appendChild(l); };
      add("icon", a, "64x64"); add("apple-touch-icon", b);
    } catch (e) { /* keep the static icon */ }
  }
  function apply(c) {
    c = ok(c) ? c.toLowerCase() : DEF;
    document.documentElement.style.setProperty("--logo", c);
    if (c !== DEF) setIcon(c);
    return c;
  }
  function cache(c) { try { localStorage.setItem(KEY, ok(c) ? c : ""); } catch (e) {} }
  window.BRAND = { DEF, ok, apply, cache, lum };
  try { apply(localStorage.getItem(KEY)); } catch (e) { apply(""); }
})();
