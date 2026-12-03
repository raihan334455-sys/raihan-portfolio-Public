/* Cookie consent + analytics. Google Analytics (GA4) only loads after the visitor clicks Accept. */
(function () {
  const KEY = "rqr-consent", IDK = "rqr-ga4";
  let id = "", loaded = false, box = null;
  const get = () => { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  const put = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const okId = v => /^G-[A-Z0-9]{4,14}$/.test(v || "");
  try { id = localStorage.getItem(IDK) || ""; } catch (e) {}
  function load() {
    if (loaded || !okId(id) || get() !== "granted") return; loaded = true;
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    gtag("js", new Date()); gtag("config", id, { anonymize_ip: true });
    const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id); document.head.appendChild(s);
  }
  function clearGA() {
    if (okId(id)) window["ga-disable-" + id] = true;
    const host = location.hostname.split("."), dom = ["", "." + host.slice(-2).join(".")];
    document.cookie.split(";").forEach(c => { const n = c.split("=")[0].trim(); if (/^_ga|^_gid/.test(n)) dom.forEach(d => document.cookie = n + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + (d ? ";domain=" + d : "")); });
  }
  function close() { if (box) { box.remove(); box = null; } }
  function decide(v) { put(v); close(); if (v === "granted") load(); else clearGA(); }
  function open() {
    close(); box = document.createElement("div"); box.className = "cc"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Cookie consent");
    box.innerHTML = '<p>I use cookies for anonymous analytics so I can improve this site. You can accept or decline. <a href="privacy.html">Privacy Policy</a></p><div class="cc-b"><button type="button" class="btn" data-a="granted">Accept</button><button type="button" class="btn ghost" data-a="denied">Decline</button></div>';
    box.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) decide(b.dataset.a); });
    document.body.appendChild(box);
  }
  window.CONSENT = {
    setId(v) { v = String(v || "").trim().toUpperCase(); id = okId(v) ? v : ""; try { localStorage.setItem(IDK, id); } catch (e) {} load(); },
    open
  };
  function init() {
    if (!get()) open(); else load();
    document.addEventListener("click", e => { if (e.target.closest("#cookieSettings")) { e.preventDefault(); open(); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
