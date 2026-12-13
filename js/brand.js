/* Site colour + logo colour. One colour wheel pick (hue + saturation) re-themes the whole website. */
(function () {
  const DEF = "#e53935", K_SITE = "rqr-site", K_LOGO = "rqr-logo";
  const SRC = document.currentScript ? new URL("../assets/logo-mask.png", document.currentScript.src).href : "assets/logo-mask.png";
  const ok = c => /^#[0-9a-f]{6}$/i.test(c || "");
  const lum = h => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rl = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); };
  const ratio = (a, b) => { const x = rl(a), y = rl(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mixHex = (a, b) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); return "#" + [16, 8, 0].map(s => Math.round(((p >> s & 255) + (q >> s & 255)) / 2).toString(16).padStart(2, "0")).join(""); };
  const accentFor = (H, S, bgHex) => { let l = .47, c = hslHex(H, S, l); while (l > .2 && ratio(c, bgHex) < 4.6) { l -= .01; c = hslHex(H, S, l); } return c; };
  const onAccent = (H, Sv, l3) => { const mid = mixHex(hslHex(H, Sv, l3), hslHex(H, Sv * .67, .47)); return ratio("#ffffff", mid) >= 4.5 || ratio("#ffffff", mid) >= ratio("#111111", mid) ? "#ffffff" : "#111111"; };

  /* ---- colour maths ---- */
  function hexHsl(hex) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return [h, s, l];
  }
  function hslHex(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
    return "#" + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("");
  }
  const hsvHex = (h, s, v) => { const l = v * (1 - s / 2); return hslHex(h, l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l), l); };
  function hexHsv(hex) { const [h, sl, l] = hexHsl(hex), v = l + sl * Math.min(l, 1 - l); return [h, v ? 2 * (1 - l / v) : 0, v]; }

  /* ---- palette from one colour ---- */
  function params(hex) {
    const [H, S] = hexHsl(hex), f = S < .12 ? S / .12 : 1, Sv = S < .12 ? S : Math.max(S, .6);
    return { H: Math.round(H), S, f, Sv };
  }
  const autoLogo = hex => { if (!ok(hex)) return DEF; const p = params(hex); return hslHex(p.H, clamp(p.Sv * .77, 0, 1), .55); };
  function css(hex) {
    const { H, f, Sv } = params(hex);
    const h = (s, l, a = 1) => `hsla(${H},${Math.round(clamp(s, 0, 1) * 100)}%,${+(l * 100).toFixed(1)}%,${a})`;
    const c2 = h(Sv, .66), c3 = h(Sv, .5), c4 = h(Sv * .67, .47), c5 = h(Sv, .25), bg = h(.07 * f, .08);
    const shared = `--c2:${c2};--c3:${c3};--c4:${c4};--c5:${c5};--c1:${h(f, .96)};--c3-67:${h(Sv, .5, .67)};--c3-10:${h(Sv, .5, .1)};--c2-12:${h(Sv, .66, .12)};--c3-27:${h(Sv, .5, .27)};--dk1:${h(.07 * f, .125)};--dk2:${bg};--hrot:${H}deg;--hsat:${f.toFixed(2)};--on-accent:${onAccent(H, Sv, .5)};`;
    const dark = `html:root,html[data-theme=dark],html [data-theme=dark]{${shared}--bg:${bg};--text:${h(.1 * f, .95)};--muted:${h(.07 * f, .67)};--line:rgba(255,255,255,.11);--accent:${c2};` +
      `--g1:${h(Sv, .25, .6)};--g2:${h(Sv * .67, .47, .15)};--grid:rgba(255,255,255,.03);--nav-bg:${h(.07 * f, .08, .8)};--glow:${h(Sv, .5, .33)};--glow2:${h(Sv, .66, .67)};--hover-tint:${h(Sv, .66, .13)};` +
      `--card:linear-gradient(145deg,${h(.07 * f, .125, .8)},${h(.07 * f, .095, .8)});--card-glow:${h(Sv, .5, .2)};--hero-bg:linear-gradient(135deg,${h(.07 * f, .125, .85)},${bg});` +
      `--hero-shadow:0 0 60px ${h(Sv, .25, .4)},inset 0 0 70px ${h(Sv, .25, .2)};--tag-bg:${h(Sv, .25, .2)};--chip-bg:${h(.07 * f, .125, .8)};--thumb-bg:linear-gradient(135deg,${c5},${h(.07 * f, .095)});` +
      `--input-bg:${h(.07 * f, .065)};--card-solid:${h(.07 * f, .11)};--em-shadow:drop-shadow(0 0 18px ${h(Sv, .5, .4)});--hvis-shadow:drop-shadow(0 0 40px ${h(Sv, .5, .47)})}`;
    const light = `html[data-theme=light],html [data-theme=light]{--c2:${h(Sv, .55)};--c3:${h(Sv, .45)};--on-accent:${onAccent(H, Sv, .45)};--bg:${h(.07 * f, .96)};--text:${h(.22 * f, .095)};--muted:${h(.08 * f, .39)};--line:${h(Sv * .67, .47, .19)};--accent:${accentFor(H, Sv * .7, hslHex(H, .07 * f, .96))};` +
      `--g1:${h(Sv, .66, .15)};--g2:${h(f, .96, .6)};--grid:${h(Sv * .67, .47, .05)};--glow:${h(Sv, .5, .2)};--glow2:${h(Sv, .5, .4)};--hover-tint:${h(Sv, .66, .09)};` +
      `--card:linear-gradient(145deg,#ffffff,${h(.43 * f, .976)});--card-glow:${h(Sv * .67, .47, .19)};--hero-bg:linear-gradient(135deg,#ffffff,${h(f, .96)});--hero-shadow:0 20px 60px ${h(Sv * .67, .47, .12)};` +
      `--nav-bg:#ffffffd9;--chip-bg:#ffffffdd;--input-bg:#ffffff;--card-solid:#ffffff;--em-shadow:none;--tag-bg:${h(f, .96)};--thumb-bg:linear-gradient(135deg,${h(f, .96)},${h(.45 * f, .89)});--hvis-shadow:drop-shadow(0 18px 34px ${h(Sv, .25, .25)})}`;
    return dark + light;
  }

  /* ---- state ---- */
  let site = "", logo = "";
  const store = (k, v) => { try { localStorage.setItem(k, v || ""); } catch (e) {} };
  const read = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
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
  function effLogo() { return ok(logo) ? logo.toLowerCase() : autoLogo(site); }
  function refresh() {
    let st = document.getElementById("site-theme");
    if (ok(site)) { if (!st) { st = document.createElement("style"); st.id = "site-theme"; document.head.appendChild(st); } st.textContent = css(site); }
    else if (st) st.remove();
    const c = effLogo(); document.documentElement.style.setProperty("--logo", c);
    if (c !== DEF) setIcon(c);
    const m = document.querySelector('meta[name="theme-color"]');
    window.dispatchEvent(new Event("themechange"));
    if (m) m.setAttribute("content", document.documentElement.dataset.theme === "light" ? "#ffffff" : getComputedStyle(document.documentElement).getPropertyValue("--c5").trim() || "#7F0000");
  }
  window.BRAND = {
    DEF, ok, lum, hsvHex, hexHsv, autoLogo, effLogo,
    setSite(c) { site = ok(c) ? c.toLowerCase() : ""; refresh(); }, getSite: () => site, cacheSite: c => store(K_SITE, ok(c) ? c : ""),
    setLogo(c) { logo = ok(c) ? c.toLowerCase() : ""; refresh(); }, getLogo: () => logo, cacheLogo: c => store(K_LOGO, ok(c) ? c : "")
  };
  site = ok(read(K_SITE)) ? read(K_SITE).toLowerCase() : ""; logo = ok(read(K_LOGO)) ? read(K_LOGO).toLowerCase() : "";
  refresh();
})();
