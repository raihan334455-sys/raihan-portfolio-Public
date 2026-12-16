const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fixUrl = u => { u = String(u || "").trim(); if (!/\s|%20/.test(u)) return u; const m = u.match(/https?:?\/\/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[\/?#][^\s]*)?/gi); return m ? m[m.length - 1].replace(/^(https?):?\/\//i, "$1://") : u; };
const safe = u => { u = fixUrl(u); if (/^@[\w.]{2,30}$/.test(u)) return "https://www.instagram.com/" + u.slice(1) + "/"; if (/^(https?:|mailto:|tel:)/i.test(u)) return u; if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "#"; return "https://" + u; };
const lines = s => String(s || "").split("\n").map(l => l.split("|").map(x => x.trim())).filter(l => l[0]);
const ICONS = [[/instagram/, "instagram"], [/facebook|fb\.com/, "facebook-f"], [/youtu/, "youtube"], [/behance/, "behance"], [/dribbble/, "dribbble"], [/linkedin/, "linkedin-in"], [/twitter|\/\/(www\.)?x\.com/, "x-twitter"], [/tiktok/, "tiktok"], [/wa\.me|whatsapp/, "whatsapp"], [/t\.me|telegram/, "telegram"], [/github/, "github"], [/pinterest/, "pinterest"], [/discord/, "discord"], [/vimeo/, "vimeo-v"], [/fiverr/, "fiverr"], [/upwork/, "upwork"], [/figma/, "figma"], [/artstation/, "artstation"], [/snapchat/, "snapchat"], [/medium\.com/, "medium"], [/spotify/, "spotify"], [/soundcloud/, "soundcloud"]];
const icon = (l, u) => { const t = (l + " " + u).toLowerCase(); if (/^mailto:/.test(u)) return "fa-solid fa-envelope"; if (/^tel:/.test(u)) return "fa-solid fa-phone"; for (const [r, c] of ICONS) if (r.test(t)) return "fa-brands fa-" + c; return "fa-solid fa-globe"; };
const DEF = {
  role: "Creative Designer", tagline: "I design visuals that make an impact.",
  intro: "I design posters, videos and brand visuals that make your work stand out.",
  bio: "I am Raihan, a creative designer. I work with design, video and visual storytelling to create work that people remember.",
  avail: "Open to new projects",
  services: "Brand Identity|Logos, colors and brand guidelines.\nSocial Media Design|Posts, covers and campaign designs.\nPoster & Print|Posters, flyers and print-ready designs.\nVideo Editing|Reels, promos and YouTube video editing.\nMotion Graphics|Animated titles and visual effects.\nUI/UX Design|Screen designs for websites and apps.",
  skills: "Photoshop\nIllustrator\nPremiere Pro\nAfter Effects\nFigma"
};
const SVC_ICONS = ["fa-pen-nib", "fa-hashtag", "fa-print", "fa-film", "fa-wand-magic-sparkles", "fa-object-group"];
let items = [], active = "All", EMAIL = "", NAME = "RAIHAN RQR";
const mediaKind = p => {
  const u = String(p?.media_url || "");
  const path = u.split(/[?#]/)[0].toLowerCase();
  return String(p?.media_type || "").toLowerCase() === "video" || /\.(mp4|webm|ogg|mov|m4v|m3u8)$/.test(path) || /youtu\.be|youtube\.com|vimeo\.com|instagram\.com\/(?:reel|p|tv)\/|facebook\.com|fb\.watch|tiktok\.com\/@[^/]+\/video\//i.test(u) ? "video" : "image";
};
const videoPoster = p => {
  if (p?.thumbnail_url || p?.poster_url) return p.thumbnail_url || p.poster_url;
  const u = String(p?.media_url || ""), m = u.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? "https://img.youtube.com/vi/" + m[1] + "/hqdefault.jpg" : "";
};

function applySettings(set) {
  const g = k => set[k] || DEF[k] || "";
  NAME = g("name") || NAME;
  document.title = NAME + " — " + g("role");
  document.querySelectorAll("#brandName,#iName,.fname").forEach(e => e.textContent = NAME);
  $("#role").textContent = g("role");
  const w = g("tagline").split(" "), n = Math.min(2, w.length - 1);
  $("#tagline").innerHTML = n > 0 ? esc(w.slice(0, -n).join(" ")) + " <em>" + esc(w.slice(-n).join(" ")) + "</em>" : esc(w.join(" "));
  $("#intro").textContent = g("intro"); $("#bio").textContent = g("bio");
  $("#availChip").textContent = g("avail"); $("#iAvail").textContent = g("avail");
  EMAIL = set.email || "raihan334455@gmail.com";
  $("#iEmailRow").hidden = !EMAIL; $("#iEmail").textContent = EMAIL;
  $("#iLocRow").hidden = !set.location; $("#iLoc").textContent = set.location || "";

  const st = lines(set.stats), sIc = ["fa-calendar-check", "fa-code-branch", "fa-users", "fa-layer-group"];
  $("#statsWrap").hidden = !st.length;
  $("#stats").innerHTML = st.slice(0, 6).map((s, i) => `<div class="cd stat rv" style="--d:${i * .08}s"><i class="fa-solid ${sIc[i % 4]}"></i><div><strong data-to="${esc(s[0])}">${esc(s[0])}</strong><span>${esc(s[1] || "")}</span></div></div>`).join("");

  $("#svc").innerHTML = lines(g("services")).map((s, i) => `<div class="cd svc rv" style="--d:${(i % 6) * .08}s"><i class="fa-solid ${SVC_ICONS[i % 6]}"></i><h4>${esc(s[0])}</h4><p>${esc(s[1] || "")}</p></div>`).join("");
  $("#skl").innerHTML = lines(g("skills")).map((s, i) => { const p = parseInt(s[1]); return `<div class="cd skill rv" style="--d:${(i % 6) * .06}s"><div>${esc(s[0])}${p ? `<span>${p}%</span>` : ""}</div>${p ? `<div class="bar"><i data-w="${Math.min(p, 100)}"></i></div>` : ""}</div>`; }).join("");

  let extra = [];
  if (set.links !== undefined) { try { extra = JSON.parse(set.links).map(x => [x.label, x.url]); } catch (e) {} }
  else extra = [["Instagram", set.instagram], ["Behance", set.behance]];
  const links = [["Email", EMAIL && "mailto:" + EMAIL], ...extra].filter(l => l[1]);
  ldUpdate(extra.map(x => x[1]).filter(u => /^https?:\/\//i.test(u)));
  const P = personalOf(set); renderPersonal(P);
  CD.name = NAME; CD.services = lines(g("services")).map(s => s[0]); CD.skills = lines(g("skills")).map(s => s[0]); CD.links = links.filter(l => !/^mailto:/i.test(l[1])).map(l => [l[0], safe(l[1])]).concat(EMAIL ? [["Email", "mailto:" + EMAIL]] : []); pushCosmos();
  const ic = links.map(([n, u]) => { const h = safe(u); return `<a href="${esc(h)}" title="${esc(n)}" aria-label="${esc(n)}" target="_blank" rel="noopener"><i class="${icon(n, h)}"></i></a>`; }).join("");
  ["#heroLinks", "#contactLinks", "#footLinks"].forEach(s => $(s).innerHTML = ic);
  $("#cInfo").innerHTML = [[EMAIL, "fa-regular fa-envelope", "Email"], [P.phone.show && P.phone.v, "fa-solid fa-phone", "Phone"], [set.location, "fa-solid fa-location-dot", "Location"], [g("avail"), "fa-regular fa-clock", "Status"]].filter(x => x[0]).map(x => `<div class="ci"><i class="${x[1]}"></i><div><small>${x[2]}</small>${esc(x[0])}</div></div>`).join("");
  observe();
}

let cur = 0, shownList = [];
function render(keep) {
  if (!keep) cur = 0;
  const cats = ["All", ...new Set(items.map(p => p.category))];
  $("#filters").innerHTML = cats.map(c => `<button class="filter ${c === active ? "active" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  const list = items.filter(p => active === "All" || p.category === active);
  shownList = list; cur = Math.min(cur, Math.max(0, list.length - 1));
  CD.projects = items.map(p => p.title); pushCosmos();
  const pc = $("#pcount"); pc.hidden = !items.length; pc.innerHTML = `<b>${String(list.length).padStart(2, "0")}</b> ${list.length === 1 ? "project" : "projects"}`;
  const g = $("#projectGrid"); g.classList.toggle("deck-empty", !list.length);
  g.innerHTML = list.map((p, i) => {
    const u = esc(p.media_url || ""), t = esc(p.title);
    const isVideo = mediaKind(p) === "video";
    const poster = esc(videoPoster(p));
    const isInstagram = /instagram\.com\/(?:reel|p|tv)\//i.test(p.media_url || "");
    const media = isVideo && p.media_url ? ( poster ? `<img class="pmedia" src="${poster}" alt="${t}" loading="lazy" decoding="async">` : `<div class="vplaceholder pmedia" aria-hidden="true">${isInstagram ? "Instagram Reel · ▶" : "▶"}</div>`) 
      : p.media_url ? `<img class="pmedia" src="${u}" alt="${t}" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer">` : "";
    const mark = esc(((p.client || p.title || "").trim()[0] || "").toUpperCase());
    return `<article class="panel c${i % 3}" role="button" aria-label="${t}" data-i="${i}">${media}
      <div class="ptop"><span>Project ${String(i + 1).padStart(2, "0")}</span><span class="pmark">${mark}</span></div>
      <div class="pcenter"><h3 class="ptit">${t}</h3>${p.media_url ? `<button type="button" class="pplay" aria-label="${isVideo ? "Watch full video" : "View full image"}">${isVideo ? "&#9654;" : '<i class="fa-solid fa-expand"></i>'}</button>` : ""}</div>
      <div class="pbot-wrap">${p.description ? `<p class="pdesc">${esc(p.description)}</p>` : ""}<div class="pbot">${p.category ? `<div><span>Category</span><strong>${esc(p.category)}</strong></div>` : ""}${p.client ? `<div><span>Client</span><strong>${esc(p.client)}</strong></div>` : ""}${p.url ? `<a href="${esc(safe(p.url))}" target="_blank" rel="noopener">View project <i class="fa-solid fa-arrow-up-right"></i></a>` : ""}</div></div></article>`;
  }).join("") || `<div class="empty">New work is coming soon.</div>`;
  paint(); observe();
}
function paint() {
  const n = shownList.length, cards = document.querySelectorAll("#projectGrid .panel");
  const W = grid.clientWidth, cw = cards[0] ? cards[0].offsetWidth : 0;
  const mobile = matchMedia("(max-width: 620px)").matches;
  const m = Math.max(1, n - 1 - cur), step = mobile ? W + 18 : Math.max(14, Math.min(W > 700 ? 110 : 44, (W - cw - 8) / m));
  cards.forEach((el, i) => {
    const o = i - cur, on = o === 0, show = mobile ? on : (o === 0 || (o > 0 && o * step < W - 20));
    el.style.setProperty("--x", (o >= 0 ? o * step : -cw * .3) + "px");
    el.style.setProperty("--hx", mobile ? "0px" : Math.max(0, Math.min(o * step, W - cw)) + "px");
    el.style.setProperty("--sy", o > 0 ? Math.max(.82, 1 - o * .035) : o < 0 ? .96 : 1);
    el.style.setProperty("--ao", o >= 0 ? Math.min(o, 5) : 9);
    el.style.setProperty("--v", show ? 1 : 0);
    el.style.setProperty("--z", o >= 0 ? 100 - Math.min(o, 90) : 1);
    el.style.pointerEvents = show ? "" : "none";
    el.classList.toggle("active", on); el.setAttribute("aria-current", on); el.tabIndex = on ? 0 : -1;
    const v = el.querySelector("video.pmedia"); if (v) v.pause(); /* card videos stay paused; the full video plays only when opened */
  });
  $("#accNav").hidden = n < 2;
  $("#accPage").textContent = String(n ? cur + 1 : 0).padStart(2, "0") + " / " + String(n).padStart(2, "0");
  $("#accPrev").disabled = cur <= 0; $("#accNext").disabled = cur >= n - 1;
}
addEventListener("resize", () => paint());
function go(i, focus) {
  i = Math.max(0, Math.min(shownList.length - 1, i));
  if (i !== cur) { cur = i; paint(); }
  if (focus) { const el = document.querySelectorAll("#projectGrid .panel")[cur]; if (el) el.focus({ preventScroll: true }); }
}
/* Project 1 sits in front on the left; the rest peek out to the right. Swipe/drag/scroll left (or press ->) to bring the next one forward. */
const grid = $("#projectGrid"), lb = $("#lb"), lbV = $("#lbVideo"), lbI = $("#lbImg"), lbF = $("#lbFrame");
let sx = null, moved = false, wl = false;
grid.addEventListener("pointerdown", e => { if (e.button > 0) return; sx = e.clientX; moved = false; });
addEventListener("pointerup", e => {
  if (sx === null) return; const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 45) { moved = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(() => moved = false, 60); }
});
addEventListener("pointercancel", () => sx = null);
grid.addEventListener("wheel", e => {
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 12) {
    e.preventDefault(); if (!wl) { go(cur + (e.deltaX > 0 ? 1 : -1)); wl = true; setTimeout(() => wl = false, 350); }
  }
}, { passive: false });
const hoverDev = matchMedia("(hover:hover)").matches;
grid.addEventListener("click", e => {
  if (moved) return;
  const p = e.target.closest(".panel"); if (!p || e.target.closest("a")) return;
  const i = +p.dataset.i, pr = shownList[i];
  if (i !== cur) { go(i, true); if (hoverDev) openLb(pr); } else openLb(pr);
});
grid.addEventListener("keydown", e => {
  const p = e.target.closest(".panel"); if (!p || e.target !== p) return;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(cur + 1, true); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(cur - 1, true); }
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(+p.dataset.i, true); }
});
$("#accPrev").onclick = () => go(cur - 1);
$("#accNext").onclick = () => go(cur + 1);
function getMediaEmbed(raw) {
  try {
    const u = new URL(raw); const host = u.hostname.replace(/^www\./, '').toLowerCase();
    let m;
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
  if (!p || !p.media_url) return;
  const vid = mediaKind(p) === "video";
  const embed = getMediaEmbed(p.media_url);
  lbV.hidden = !vid || !!embed; lbI.hidden = vid; if (lbF) lbF.hidden = !(vid && embed);
  if (embed && lbF) { lbF.src = embed; }
  else if (vid) { lbV.src = p.media_url; lbV.load(); lbV.play().catch(() => {}); }
  else { lbI.src = p.media_url; lbI.alt = p.title || ""; }
  lb.classList.add("open"); $("#lbClose").focus();
}
function closeLb() { lb.classList.remove("open"); lbV.pause(); lbV.removeAttribute("src"); lbV.load(); lbI.removeAttribute("src"); if (lbF) { lbF.src = "about:blank"; lbF.hidden = true; } }
$("#lbClose").onclick = closeLb;
lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });
addEventListener("keydown", e => { if (e.key === "Escape" && lb.classList.contains("open")) closeLb(); });

function countUp(el) {
  const m = el.dataset.to.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/); if (!m) return;
  const to = parseFloat(m[2]), t0 = performance.now();
  (function f(t) { const k = Math.min((t - t0) / 1500, 1), v = to * (1 - Math.pow(1 - k, 3)); el.textContent = m[1] + (to % 1 ? v.toFixed(1) : Math.round(v)) + m[3]; if (k < 1) requestAnimationFrame(f); })(t0);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const el = e.target; el.classList.add("in"); io.unobserve(el);
  el.querySelectorAll("[data-w]").forEach(b => b.style.width = b.dataset.w + "%");
  el.querySelectorAll("[data-to]").forEach(countUp);
}), { threshold: .15 });
function observe() { document.querySelectorAll(".rv:not(.in)").forEach(e => io.observe(e)); }

const sections = [...document.querySelectorAll(".links a")];
addEventListener("scroll", () => {
  let cur = "#home";
  sections.forEach(a => { const s = document.querySelector(a.getAttribute("href")); if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = a.getAttribute("href"); });
  sections.forEach(a => a.classList.toggle("on", a.getAttribute("href") === cur));
}, { passive: true });
$("#filters").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b) { active = b.dataset.c; render(); } });

/* Search-engine structured data (Person + WebSite). Built here so it always uses the real address and the social links saved in Admin. */
function ldUpdate(same) {
  const base = location.origin + location.pathname.replace(/index\.html$/, ""), nm = (NAME || "RAIHAN RQR").trim();
  const title = nm.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const alt = [...new Set([nm, title, title.replace(/\bRqr\b/, "RQR"), nm.toLowerCase()])].filter(x => x !== nm);
  const data = { "@context": "https://schema.org", "@graph": [
    { "@type": "Person", "@id": base + "#person", name: nm, alternateName: alt, jobTitle: "Creative Designer", url: base, image: base + "assets/og-image.jpg", sameAs: [...new Set(same)] },
    { "@type": "WebSite", "@id": base + "#website", name: nm, alternateName: alt, url: base, publisher: { "@id": base + "#person" } } ] };
  let s = document.getElementById("ld");
  if (!s) { s = document.createElement("script"); s.type = "application/ld+json"; s.id = "ld"; document.head.appendChild(s); }
  s.textContent = JSON.stringify(data);
}

/* ---------- Personal information (editable in Admin > Personal Info) ---------- */
const PERSONAL = [["phone", "Mobile", "01914272768"], ["father", "Father's name", "Md. Belayet"], ["mother", "Mother's name", "Rashida Begum"], ["address", "Permanent address", "Badolkathi, Bashonda, Jalokathi, Jalokathi"],
  ["dob", "Date of birth", "23 October, 1997"], ["religion", "Religion", "Islam"], ["blood", "Blood group", "B(+)"], ["gender", "Gender", "Male"], ["nationality", "Nationality", "Bangladeshi (by birth)"]];
function personalOf(set) {
  let s = {}; try { s = JSON.parse(set.personal || "{}") || {}; } catch (e) {}
  const o = {}; PERSONAL.forEach(([k, l, d]) => { const x = s[k] || {}; o[k] = { label: l, v: typeof x.v === "string" ? x.v.trim() : d, show: x.s === undefined ? true : !!x.s }; }); return o;
}
function renderPersonal(P) {
  const row = (l, v) => `<div class="pi-i"><span>${esc(l)}</span><b>${v}</b></div>`, out = [];
  PERSONAL.forEach(([k]) => {
    const p = P[k]; if (!p.show || !p.v) return;
    if (k === "phone") { out.push(row(p.label, `<a href="tel:${esc(p.v.replace(/[^\d+]/g, ""))}">${esc(p.v)}</a>`)); if (EMAIL) out.push(row("Email", `<a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a>`)); }
    else out.push(row(p.label, esc(p.v)));
  });
  $("#piCard").hidden = !out.length; $("#piGrid").innerHTML = out.join("");
}

/* ---------- Constellation + Explore menu data ---------- */
const CD = { name: "", services: [], skills: [], projects: [], links: [], key: "" };
let cpT = 0;
function pushCosmos() {
  clearTimeout(cpT); cpT = setTimeout(() => {
    const key = JSON.stringify([CD.name, CD.services, CD.skills, CD.projects, CD.links]); if (key === CD.key) return; CD.key = key;
    if (window.COSMOS) COSMOS.update({ name: CD.name, services: CD.services, skills: CD.skills, projects: CD.projects, links: CD.links }); buildExplore();
  }, 60);
}
window.APP = { goProject(i) { active = "All"; render(false); go(i, false); const el = $("#projects"); if (el) el.scrollIntoView({ behavior: "smooth" }); } };
function buildExplore() {
  const box = $("#exGrid"); if (!box) return;
  const sec = [["about", "About"], ["services", "Services"], ["skills", "Skills"], ["projects", "Projects"], ["contact", "Contact"]];
  box.innerHTML = `<div><h3>Explore</h3>${sec.map(([id, l], i) => `<a href="#${id}" data-x><em>0${i + 1}</em>${l}</a>`).join("")}<a href="projects.html"><em>&nearr;</em>All projects</a></div>`
    + (CD.projects.length ? `<div><h3>Projects</h3>${CD.projects.map((p, i) => `<button type="button" data-p="${i}">${esc(p)}</button>`).join("")}</div>` : "")
    + (CD.services.length ? `<div><h3>Services</h3>${CD.services.map(s => `<a href="#services" data-x>${esc(s)}</a>`).join("")}</div>` : "")
    + `<div><h3>Say hello</h3>${CD.links.map(l => `<a href="${esc(l[1])}" ${/^https?:/i.test(l[1]) ? 'target="_blank" rel="noopener"' : ""}>${esc(l[0])}</a>`).join("")}</div>`;
}
(function exploreUi() {
  const ex = $("#explore"), btn = $("#exploreBtn"); if (!ex || !btn) return; let from = null;
  const open = () => { from = document.activeElement; ex.hidden = false; document.body.classList.add("ex-open"); $("#exClose").focus(); };
  const close = () => { ex.hidden = true; document.body.classList.remove("ex-open"); if (from) from.focus({ preventScroll: true }); };
  btn.addEventListener("click", open); $("#exClose").addEventListener("click", close);
  ex.addEventListener("click", e => { if (e.target === ex) return close(); if (e.target.closest("[data-x]")) close(); const p = e.target.closest("[data-p]"); if (p) { close(); window.APP.goProject(+p.dataset.p); } });
  addEventListener("keydown", e => { if (e.key === "Escape" && !ex.hidden) close(); });
})();
const T0 = Date.now();
function fmsg(t, cls) { const el = $("#fstat"); el.textContent = t || ""; el.className = "fstat" + (cls ? " " + cls : ""); }
$("#cform").addEventListener("submit", e => {
  e.preventDefault();
  const clean = s => String(s || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  const name = clean($("#fn").value).replace(/\s+/g, " "), mail = clean($("#fe").value), msg = clean($("#fm").value);
  if ($("#fw").value) { fmsg("Thanks! Your message is on its way.", "ok"); return; }          // honeypot: bots fill the hidden field
  if (name.length < 2) { fmsg("Please enter your name (at least 2 characters).", "err"); $("#fn").focus(); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) || mail.length > 120) { fmsg("Please enter a valid email address.", "err"); $("#fe").focus(); return; }
  if (msg.length < 10) { fmsg("Please write a message (at least 10 characters).", "err"); $("#fm").focus(); return; }
  if (msg.length > 2000) { fmsg("Your message is too long (max 2000 characters).", "err"); $("#fm").focus(); return; }
  if (/(https?:\/\/[^\s]+[\s\S]*){4,}/i.test(msg)) { fmsg("Please remove some links from your message.", "err"); return; }
  if (Date.now() - T0 < 3000) { fmsg("Please take a moment to check your message, then send again.", "err"); return; }   // bots submit instantly
  let log = []; try { log = JSON.parse(localStorage.getItem("rqr-cf") || "[]").filter(t => Date.now() - t < 600000); } catch (x) {}
  if (log.length >= 3) { fmsg("You have sent several messages recently. Please try again in a few minutes.", "err"); return; }
  if (!EMAIL) { fmsg("The email address is not set up yet. Please try again later.", "err"); return; }
  try { log.push(Date.now()); localStorage.setItem("rqr-cf", JSON.stringify(log)); } catch (x) {}
  fmsg("Opening your email app — press send there to deliver your message.", "ok");
  location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Message from " + name) + "&body=" + encodeURIComponent(msg + "\n\n— " + name + " (" + mail + ")");
});
$("#yr").textContent = new Date().getFullYear();

async function boot() {
  applySettings({});
  render();
  if (!CFG.ok) {
    $("#projectGrid").innerHTML = `<div class="notice">Supabase configuration is missing or invalid. Check js/config.js.</div>`;
    return;
  }
  try {
    if (!window.supabase?.createClient) throw new Error("Supabase library did not load. Check your internet connection or CDN access.");
    const sb = window.supabase.createClient(CFG.url, CFG.key);
    const [s, p] = await Promise.all([
      sb.from("settings").select("*"),
      sb.from("projects").select("*").order("created_at", { ascending: false })
    ]);
    if (s.error) console.warn("Could not load portfolio settings:", s.error.message);
    else { const set = Object.fromEntries((s.data || []).map(r => [r.key, r.value])); applySettings(set); BG.apply(BG.parse(set.bg)); BG.cache(set.bg); HERO.apply(HERO.parse(set.hero_img)); HERO.cache(set.hero_img); CONSENT.setId(set.ga4); BRAND.cacheSite(set.site_color); BRAND.setSite(set.site_color); BRAND.cacheLogo(set.logo_color); BRAND.setLogo(set.logo_color); }
    if (p.error) throw p.error;
    items = p.data || [];
    render();
  } catch (err) {
    console.error("Portfolio loading failed:", err);
    $("#projectGrid").innerHTML = `<div class="notice">Could not load projects: ${esc(err.message || "Unknown error")}. Check Supabase tables, permissions and connection.</div>`;
  }
}
boot();
