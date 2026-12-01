/* Section backgrounds (Theme Background). Shared by the website and the admin panel. */
(function () {
  const SECTIONS = [["hero", "Home / Hero", "#home"], ["about", "About", "#about"], ["services", "Services", "#services"], ["skills", "Skills", "#skills"], ["projects", "Projects", "#projects"], ["contact", "Contact", "#contact"], ["footer", "Footer", "footer"]];
  const POS = [["center", "Center"], ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"], ["top left", "Top Left"], ["top right", "Top Right"], ["bottom left", "Bottom Left"], ["bottom right", "Bottom Right"]];
  const SIZE = [["cover", "Cover"], ["contain", "Contain"]];
  const DEF = { u: "", b: 0, o: 60, p: "center", s: "cover" };
  const KEY = "rqr-bg";
  const num = (v, min, max, d) => { v = parseFloat(v); return isNaN(v) ? d : Math.min(max, Math.max(min, v)); };
  const slot = x => { x = x || {}; return { u: /^https?:\/\//i.test(x.u || "") ? String(x.u) : "", b: num(x.b, 0, 30, DEF.b), o: num(x.o, 0, 100, DEF.o), p: POS.some(a => a[0] === x.p) ? x.p : DEF.p, s: SIZE.some(a => a[0] === x.s) ? x.s : DEF.s }; };
  function parse(raw) {
    let j = {}; try { j = JSON.parse(raw || "{}") || {}; } catch (e) {}
    const o = {}; SECTIONS.forEach(([k]) => { const s = j[k] || {}; o[k] = { light: slot(s.light), dark: slot(s.dark) }; }); return o;
  }
  const cssUrl = u => "url('" + u.replace(/['"()\\\s<>&]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")) + "')";
  const one = (c, x) => x.u ? `<i class="${c}" style="${x.b ? `inset:-${x.b * 2}px;filter:blur(${x.b}px);` : ""}background-image:${cssUrl(x.u)};background-position:${x.p};background-size:${x.s};opacity:${x.o / 100}"></i>` : "";
  function wrap(sec, full) {
    const h = one("d", sec.dark) + one("l", sec.light);
    return h ? `<div class="sbg${full ? " full" : ""}" aria-hidden="true">${h}</div>` : "";
  }
  function apply(cfg) {
    SECTIONS.forEach(([k, , sel]) => {
      const el = document.querySelector(sel); if (!el) return;
      el.querySelectorAll(":scope>.sbg").forEach(n => n.remove());
      const h = wrap(cfg[k], k !== "hero" && k !== "footer");
      if (h) el.insertAdjacentHTML("afterbegin", h);
    });
  }
  function cache(raw) { try { localStorage.setItem(KEY, raw || ""); } catch (e) {} }
  window.BG = { SECTIONS, POS, SIZE, DEF, parse, wrap, apply, cache };
  if (document.querySelector("#home")) { try { apply(parse(localStorage.getItem(KEY))); } catch (e) {} }
})();
