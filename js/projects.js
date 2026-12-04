/* All Projects page */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fixUrl = u => { u = String(u || "").trim(); if (!/\s|%20/.test(u)) return u; const m = u.match(/https?:?\/\/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[\/?#][^\s]*)?/gi); return m ? m[m.length - 1].replace(/^(https?):?\/\//i, "$1://") : u; };
const safe = u => { u = fixUrl(u); if (/^@[\w.]{2,30}$/.test(u)) return "https://www.instagram.com/" + u.slice(1) + "/"; if (/^(https?:|mailto:|tel:)/i.test(u)) return u; if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "#"; return "https://" + u; };
let items = [], active = "All", query = "";

function render() {
  const cats = ["All", ...new Set(items.map(p => p.category).filter(Boolean))];
  $("#filters").innerHTML = cats.map(c => `<button type="button" class="filter ${c === active ? "active" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  const q = query.trim().toLowerCase();
  const list = items.filter(p => (active === "All" || p.category === active) && (!q || [p.title, p.category, p.client, p.description].some(v => String(v || "").toLowerCase().includes(q))));
  const pc = $("#pcount"); pc.hidden = !items.length; pc.innerHTML = `<b>${String(list.length).padStart(2, "0")}</b> ${list.length === 1 ? "project" : "projects"}`;
  $("#pgrid").innerHTML = list.map((p, i) => {
    const u = esc(p.media_url || ""), t = esc(p.title), vid = p.media_type === "video" && p.media_url;
    const media = vid ? `<video src="${u}#t=0.1" muted playsinline preload="metadata"></video><span class="pplayb" aria-hidden="true">&#9654;</span>`
      : p.media_url ? `<img src="${u}" alt="${t}" loading="lazy" decoding="async">` : "";
    return `<article class="cd pc" data-i="${i}" ${p.media_url ? 'tabindex="0" role="button" aria-label="Open ' + t + '"' : ""}>
      <div class="pth">${media}${p.category ? `<span class="pcat">${esc(p.category)}</span>` : ""}</div>
      <div class="pb">${p.client ? `<small>${esc(p.client)}</small>` : ""}<h3>${t}</h3>${p.description ? `<p>${esc(p.description)}</p>` : ""}${p.url ? `<a href="${esc(safe(p.url))}" target="_blank" rel="noopener">View project <i class="fa-solid fa-arrow-up-right"></i></a>` : ""}</div></article>`;
  }).join("") || `<div class="empty">${items.length ? "No projects match your search." : "New work is coming soon."}</div>`;
  $("#pgrid").dataset.n = list.length; window.__list = list;
}
$("#filters").addEventListener("click", e => { const b = e.target.closest(".filter"); if (b) { active = b.dataset.c; render(); } });
$("#q").addEventListener("input", e => { query = e.target.value; render(); });

const lb = $("#lb"), lbV = $("#lbVideo"), lbI = $("#lbImg");
function openLb(p) {
  if (!p || !p.media_url) return; const vid = p.media_type === "video";
  lbV.hidden = !vid; lbI.hidden = vid;
  if (vid) { lbV.src = p.media_url; lbV.play().catch(() => {}); } else { lbI.src = p.media_url; lbI.alt = p.title || ""; }
  lb.classList.add("open"); $("#lbClose").focus();
}
function closeLb() { lb.classList.remove("open"); lbV.pause(); lbV.removeAttribute("src"); lbV.load(); lbI.removeAttribute("src"); }
$("#pgrid").addEventListener("click", e => { if (e.target.closest("a")) return; const c = e.target.closest(".pc"); if (c) openLb((window.__list || [])[+c.dataset.i]); });
$("#pgrid").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("pc")) { e.preventDefault(); openLb((window.__list || [])[+e.target.dataset.i]); } });
$("#lbClose").onclick = closeLb; lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });
addEventListener("keydown", e => { if (e.key === "Escape" && lb.classList.contains("open")) closeLb(); });

(async function boot() {
  try {
    if (!CFG.ok) throw new Error("Supabase is not configured in js/config.js.");
    if (!window.supabase?.createClient) throw new Error("Could not load the data library. Check your internet connection.");
    const sb = window.supabase.createClient(CFG.url, CFG.key);
    const [p, s] = await Promise.all([sb.from("projects").select("*").order("created_at", { ascending: false }), sb.from("settings").select("*")]);
    if (p.error) throw p.error;
    items = p.data || [];
    const set = Object.fromEntries((s.data || []).map(r => [r.key, r.value]));
    if (set.site_color !== undefined || set.logo_color !== undefined) { BRAND.cacheSite(set.site_color); BRAND.setSite(set.site_color); BRAND.cacheLogo(set.logo_color); BRAND.setLogo(set.logo_color); }
    CONSENT.setId(set.ga4);
    render();
  } catch (err) { $("#pgrid").innerHTML = `<div class="notice">Could not load projects: ${esc(err.message || err)}</div>`; }
})();
