/* Hero + About picture: optional custom uploads for the Light and Dark theme. Shared by the site and the admin panel. */
(function () {
  const KEY = "rqr-hero", ok = u => /^https?:\/\//i.test(u || "");
  const parse = raw => { let j = {}; try { j = JSON.parse(raw || "{}") || {}; } catch (e) {} return { light: ok(j.light) ? String(j.light) : "", dark: ok(j.dark) ? String(j.dark) : "" }; };
  function apply(c) {
    const dk = c.dark || c.light, lt = c.light || c.dark;
    document.querySelectorAll(".hvis,.abvis").forEach(g => {
      const hd = g.querySelector("img.hd"); if (!hd) return;
      let hl = g.querySelector("img.hl");
      if (!dk) {                                                   // nothing uploaded: original artwork
        hd.src = hd.dataset.def; hd.removeAttribute("data-c"); hd.setAttribute("width", "736"); hd.setAttribute("height", "547");
        g.classList.remove("has-l"); if (hl) hl.remove(); return;
      }
      if (hd.getAttribute("src") !== dk) hd.src = dk;
      hd.dataset.c = "1"; hd.removeAttribute("width"); hd.removeAttribute("height"); hd.alt = hd.alt || "RAIHAN RQR";
      if (lt && lt !== dk) {
        if (!hl) { hl = document.createElement("img"); hl.className = "hl"; hl.alt = hd.alt; hl.decoding = "async"; hl.loading = "lazy"; hd.after(hl); }
        hl.dataset.c = "1"; if (hl.getAttribute("src") !== lt) hl.src = lt; g.classList.add("has-l");
      } else { g.classList.remove("has-l"); if (hl) hl.remove(); }
    });
  }
  const cache = raw => { try { localStorage.setItem(KEY, raw || ""); } catch (e) {} };
  window.HERO = { parse, apply, cache, ok };
  try { const raw = localStorage.getItem(KEY); if (raw) apply(parse(raw)); } catch (e) {}
})();
