/* All Projects page */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fixUrl = u => { u = String(u || "").trim(); if (!/\s|%20/.test(u)) return u; const m = u.match(/https?:?\/\/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[\/?#][^\s]*)?/gi); return m ? m[m.length - 1].replace(/^(https?):?\/\//i, "$1://") : u; };
const safe = u => { u = fixUrl(u); if (/^@[\w.]{2,30}$/.test(u)) return "https://www.instagram.com/" + u.slice(1) + "/"; if (/^(https?:|mailto:|tel:)/i.test(u)) return u; if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "#"; return "https://" + u; };
let items = [], active = "All", query = "";
const mediaKind = p => { const u = String(p?.media_url || ""), path = u.split(/[?#]/)[0].toLowerCase(); return String(p?.media_type || "").toLowerCase() === "video" || /\.(mp4|webm|ogg|mov|m4v|m3u8)$/.test(path) || /youtu\.be|youtube\.com|vimeo\.com|instagram\.com\/(?:reel|p|tv)\/|facebook\.com|fb\.watch|tiktok\.com\/@[^/]+\/video\//i.test(u) ? "video" : "image"; };
const videoPoster = p => {
  if (p?.thumbnail_url || p?.poster_url) return p.thumbnail_url || p.poster_url;
  const u = String(p?.media_url || ""), m = u.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? "https://img.youtube.com/vi/" + m[1] + "/hqdefault.jpg" : "";
};

function render() {
  const cats = ["All", ...new Set(items.map(p => p.category).filter(Boolean))];
  $("#filters").innerHTML = cats.map(c => `<button type="button" class="filter ${c === active ? "active" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  const q = query.trim().toLowerCase();
  const list = items.filter(p => (active === "All" || p.category === active) && (!q || [p.title, p.category, p.client, p.description].some(v => String(v || "").toLowerCase().includes(q))));
  const pc = $("#pcount"); pc.hidden = !items.length; pc.innerHTML = `<b>${String(list.length).padStart(2, "0")}</b> ${list.length === 1 ? "project" : "projects"}`;
  $("#pgrid").innerHTML = list.map((p, i) => {
    const u = esc(p.media_url || ""), t = esc(p.title), vid = mediaKind(p) === "video", poster = esc(videoPoster(p));
    const isInstagram = /instagram\.com\/(?:reel|p|tv)\//i.test(p.media_url || "");
    const media = vid ? (poster ? `<img src="${poster}" alt="${t}" loading="lazy" decoding="async"><span class="pplayb" aria-hidden="true">&#9654;</span>` : `<div class="vplaceholder" aria-hidden="true">${isInstagram ? "Instagram Reel" : ""}<span class="pplayb">&#9654;</span></div>`) 
      : p.media_url ? `<img src="${u}" alt="${t}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : "";
    return `<article class="cd pc" data-i="${i}" ${p.media_url ? 'tabindex="0" role="button" aria-label="Open ' + t + '"' : ""}>
      <div class="pth">${media}${p.category ? `<span class="pcat">${esc(p.category)}</span>` : ""}</div>
      <div class="pb">${p.client ? `<small>${esc(p.client)}</small>` : ""}<h3>${t}</h3>${p.description ? `<p>${esc(p.description)}</p>` : ""}${p.url ? `<a href="${esc(safe(p.url))}" target="_blank" rel="noopener">View project <i class="fa-solid fa-arrow-up-right"></i></a>` : ""}</div></article>`;
  }).join("") || `<div class="empty">${items.length ? "No projects match your search." : "New work is coming soon."}</div>`;
  $("#pgrid").dataset.n = list.length; window.__list = list;
}
$("#filters").addEventListener("click", e => { const b = e.target.closest(".filter"); if (b) { active = b.dataset.c; render(); } });
$("#q").addEventListener("input", e => { query = e.target.value; render(); });

const lb = $("#lb"), lbV = $("#lbVideo"), lbI = $("#lbImg"), lbF = $("#lbFrame");
function getMediaEmbed(raw) {
  try {
    const u = new URL(raw); const host = u.hostname.replace(/^www\./, '').toLowerCase(); let m;
    if (host === 'youtu.be') { m = u.pathname.split('/').filter(Boolean)[0]; if (m) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(m)}?autoplay=1&rel=0`; }
    if (host.endsWith('youtube.com')) { m = u.searchParams.get('v') || u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1]; if (m) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(m)}?autoplay=1&rel=0`; }
    if (host.endsWith('vimeo.com')) { m = u.pathname.match(/\/(?:video\/)?(\d+)/)?.[1]; if (m) return `https://player.vimeo.com/video/${m}?autoplay=1`; }
    if (host.endsWith('instagram.com')) { const path = u.pathname.match(/\/(reel|reels|p|tv)\/([^/]+)/i); if (path) return `https://www.instagram.com/${path[1]}/${path[2]}/embed/`; }
    if (host === 'fb.watch' || host.endsWith('facebook.com')) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u.href)}&show_text=0&autoplay=1`;
    if (host.endsWith('tiktok.com')) { m = u.pathname.match(/\/video\/(\d+)/)?.[1]; if (m) return `https://www.tiktok.com/player/v1/${m}?autoplay=1`; }
  } catch (e) {}
  return '';
}

function openLb(p) {
  if (!p || !p.media_url) return; const vid = mediaKind(p) === "video";
  const embed = getMediaEmbed(p.media_url);
  lbV.hidden = !vid || !!embed; lbI.hidden = vid; if (lbF) lbF.hidden = !(vid && embed);
  if (embed && lbF) { lbF.src = embed; }
  else if (vid) { lbV.src = p.media_url; lbV.load(); lbV.play().catch(() => {}); }
  else { lbI.src = p.media_url; lbI.alt = p.title || ""; }
  lb.classList.add("open"); $("#lbClose").focus();
}
function closeLb() { lb.classList.remove("open"); lbV.pause(); lbV.removeAttribute("src"); lbV.load(); lbI.removeAttribute("src"); if (lbF) { lbF.src = "about:blank"; lbF.hidden = true; } }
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
