const fixUrl = u => { u = String(u || "").trim(); if (!/\s|%20/.test(u)) return u; const m = u.match(/https?:?\/\/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[\/?#][^\s]*)?/gi); return m ? m[m.length - 1].replace(/^(https?):?\/\//i, "$1://") : u; };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const msg = (s, t) => $(s).textContent = t || "";
const BUCKET = "media", KEYS = ["name", "tagline", "intro", "bio", "email", "ga4", "role", "location", "avail", "stats", "services", "skills"];
let sb, items = [], editId = null;

function show(on) {
  $("#login").hidden = on; $("#loginWrap").hidden = on; $("#panel").hidden = !on; $("#logout").hidden = !on; document.body.classList.toggle("in", on);
  $("#admTitle").parentElement.hidden = !on;
  if (on) {
    loadSettings(); loadProjects(); tab(location.hash.slice(1));
    try { sb.auth.getSession().then(r => { const u = r && r.data && r.data.session && r.data.session.user; $("#admMail").textContent = (u && u.email) || ""; }); } catch (e) {}
  }
}
async function init() {
  if (!CFG.ok) { msg("#loginMsg", "Add your Supabase URL and key in js/config.js first."); return; }
  sb = supabase.createClient(CFG.url, CFG.key);
  const { data: { session } } = await sb.auth.getSession();
  show(!!session);
  if (!session) loginStats();
}
$("#loginForm").onsubmit = async e => {
  e.preventDefault(); if (!sb) return;
  const { error } = await sb.auth.signInWithPassword({ email: $("#em").value, password: $("#pw").value });
  error ? msg("#loginMsg", error.message) : show(true);
};
$("#logout").onclick = async () => { await sb.auth.signOut(); show(false); };

function addRow(label = "", url = "") {
  const d = document.createElement("div"); d.className = "row lrow";
  d.innerHTML = `<input class="ll" style="flex:1" placeholder="Label (Facebook)" value="${esc(label)}"><input class="lu" style="flex:2" placeholder="https://..." value="${esc(url)}"><button type="button" class="del">✕</button>`;
  $("#linkList").append(d);
}
$("#addLink").onclick = () => addRow();
$("#linkList").onclick = e => { if (e.target.classList.contains("del")) e.target.closest(".lrow").remove(); };
async function loadSettings() {
  const { data } = await sb.from("settings").select("*");
  const set = Object.fromEntries((data || []).map(r => [r.key, r.value]));
  D.set = set; dash();
  bgLoad(set.bg); heroLoad(set.hero_img); piLoad(set.personal); siteLoad(set.site_color); logoLoad(set.logo_color);
  KEYS.forEach(k => { const el = $("#s_" + k); if (el) el.value = set[k] || ""; });
  let L = []; try { L = JSON.parse(set.links || "[]"); } catch (e) {}
  if (!L.length && set.links === undefined) [["Instagram", set.instagram], ["Behance", set.behance]].forEach(([l, u]) => u && L.push({ label: l, url: u }));
  $("#linkList").innerHTML = ""; L.forEach(x => addRow(x.label, x.url));
}
$("#saveS").onclick = async () => {
  const rows = KEYS.map(k => ({ key: k, value: $("#s_" + k).value.trim() }));
  const links = [...document.querySelectorAll(".lrow")].map(r => ({ label: r.querySelector(".ll").value.trim(), url: r.querySelector(".lu").value.trim() })).filter(x => x.label && x.url);
  rows.push({ key: "links", value: JSON.stringify(links) });
  const { error } = await sb.from("settings").upsert(rows);
  msg("#sMsg", error ? error.message : "Saved ✓");
};

async function loadProjects() {
  const { data } = await sb.from("projects").select("*").order("created_at", { ascending: false });
  items = data || []; dash();
  $("#list").innerHTML = items.map(p => `<div class="row"><div class="l">${
    inferMediaType(p.media_url) === "video" ? (p.thumbnail_url ? `<img src="${esc(p.thumbnail_url)}" alt="">` : `<span class="vplaceholder" aria-hidden="true">▶</span>`) : p.media_url ? `<img src="${esc(p.media_url)}" alt="">` : ""
  }<span><b>${esc(p.title)}</b><br><small>${esc(p.category)}</small></span></div><span><button data-e="${p.id}">Edit</button><button class="del" data-d="${p.id}">Delete</button></span></div>`).join("") || "<p>No projects yet.</p>";
}
async function rmFile(url) {
  const p = url && url.split("/" + BUCKET + "/")[1];
  if (p) await sb.storage.from(BUCKET).remove([decodeURIComponent(p)]);
}
function inferMediaType(url) {
  const path = String(url || "").split(/[?#]/)[0].toLowerCase();
  if (/\.(mp4|webm|ogg|mov|m4v|m3u8)$/.test(path) || /youtu\.be|youtube\.com|vimeo\.com|instagram\.com\/(?:reel|reels|p|tv)\/|facebook\.com|fb\.watch|tiktok\.com\/@[^/]+\/video\//i.test(url)) return "video";
  return "image";
}
function reset() {
  editId = null; $("#pForm").reset(); $("#pTitle").textContent = "Add Project"; $("#pReset").hidden = true;
}
$("#pReset").onclick = reset;
$("#pForm").onsubmit = async e => {
  e.preventDefault(); $("#pSave").disabled = true; msg("#pMsg", "Saving…");
  try {
    const rec = { title: $("#title").value.trim(), category: $("#category").value.trim() || "General", client: $("#client").value.trim(), description: $("#desc").value.trim(), url: fixUrl($("#purl").value) };
    const mediaLink = fixUrl($("#mediaLink").value);
    const thumbLink = fixUrl($("#thumbLink").value);
    if (mediaLink) { rec.media_url = mediaLink; rec.media_type = inferMediaType(mediaLink); }
    if (thumbLink) rec.thumbnail_url = thumbLink;
    let f = $("#file").files[0];
    if (f && /^image\/(jpeg|png|webp)$/.test(f.type)) f = await shrinkProjectImg(f);
    if (f) {
      const path = Date.now() + "-" + f.name.replace(/[^\w.-]/g, "_");
      const up = await sb.storage.from(BUCKET).upload(path, f, { cacheControl: "31536000" });
      if (up.error) throw up.error;
      rec.media_url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      rec.media_type = f.type.startsWith("video") ? "video" : "image";
    }
    const oldMedia = editId ? items.find(x => x.id === editId)?.media_url : "";
    const { error } = editId ? await sb.from("projects").update(rec).eq("id", editId) : await sb.from("projects").insert(rec);
    if (error) throw error;
    if (f && oldMedia && oldMedia !== rec.media_url) await rmFile(oldMedia);
    reset(); await loadProjects(); msg("#pMsg", "Saved ✓");
  } catch (err) { msg("#pMsg", err.message); }
  $("#pSave").disabled = false;
};
$("#list").onclick = async e => {
  const ed = e.target.dataset.e, dl = e.target.dataset.d;
  if (ed) {
    const p = items.find(x => x.id === ed); editId = ed;
    $("#title").value = p.title; $("#category").value = p.category || ""; $("#client").value = p.client || "";
    $("#desc").value = p.description || ""; $("#purl").value = p.url || "";
    $("#mediaLink").value = p.media_url || ""; $("#thumbLink").value = p.thumbnail_url || "";
    $("#pTitle").textContent = "Edit Project"; $("#pReset").hidden = false; scrollTo({ top: 0, behavior: "smooth" });
  }
  if (dl && confirm("Delete this project?")) {
    const p = items.find(x => x.id === dl); await rmFile(p?.media_url);
    await sb.from("projects").delete().eq("id", dl); loadProjects();
  }
};

/* Compress project images before upload (max 1600px, ~82% quality) so pages load fast */
async function shrinkProjectImg(f) {
  try {
    const bmp = await createImageBitmap(f), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const type = f.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    const blob = await new Promise(r => c.toBlob(r, type, .82));
    if (!blob || blob.size >= f.size) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, "") + (type === "image/jpeg" ? ".jpg" : ".webp"), { type });
  } catch (e) { return f; }
}

/* ---------- Tabs ---------- */
const TITLES = { overview: ["Overview", "Your portfolio at a glance"], content: ["Website Content", "Text, services, skills and links shown on the site"], projects: ["Projects", "Add, edit and remove your work"], hero: ["Hero Image", "Different pictures for Light and Dark mode"], bg: ["Theme Background", "Section backgrounds for Light and Dark mode"], personal: ["Personal Info", "Details shown in the About section"], site: ["Site Color", "One colour wheel re-themes the whole website"], logo: ["Logo", "Logo colour for the site and browser tab"] };
function tab(t) {
  if (!TITLES[t]) t = "overview";
  document.querySelectorAll("#panel [data-tab]").forEach(e => e.hidden = e.dataset.tab !== t);
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  $("#admTitle").textContent = TITLES[t][0]; $("#admSub").textContent = TITLES[t][1];
  try { history.replaceState(null, "", "#" + t); } catch (e) {}
  window.scrollTo({ top: 0 });
}
$("#tabs").onclick = e => { const b = e.target.closest("[data-tab]"); if (b) tab(b.dataset.tab); };

/* ---------- Theme Background ---------- */
const SEC = BG.SECTIONS;
let bgCur = BG.parse(""), bgSaved = BG.parse(""), bgTab = {};
const EXT = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png", "image/gif": "gif", "image/svg+xml": "svg" };

function bgLoad(raw) {
  bgCur = BG.parse(raw); bgSaved = BG.parse(raw);
  const th = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  SEC.forEach(([k]) => bgTab[k] = bgTab[k] || th);
  $("#bgList").innerHTML = SEC.map(([k, label]) => `<div class="bgsec" data-s="${k}">
    <div class="bgh"><h3>${label}</h3><div class="seg"><button type="button" data-t="light">Light</button><button type="button" data-t="dark">Dark</button></div></div>
    <div class="bgbody"><div class="bgprev"><div class="pvl"></div><div><b>${label}</b><small class="pvs"></small></div></div>
    <div class="bgctl">
      <div class="ctl-row"><label class="fbtn pill ghost">Upload image<input type="file" class="f" accept="image/*"></label><button type="button" class="pill ghost rm">Remove</button><span class="bgstat"></span></div>
      <label class="rng"><span>Blur <output class="ob"></output></span><input type="range" class="b" min="0" max="30" step="1"></label>
      <label class="rng"><span>Opacity <output class="oo"></output></span><input type="range" class="o" min="0" max="100" step="1"></label>
      <div class="ctl2"><label>Position<select class="p">${BG.POS.map(x => `<option value="${x[0]}">${x[1]}</option>`).join("")}</select></label>
      <label>Size<select class="s">${BG.SIZE.map(x => `<option value="${x[0]}">${x[1]}</option>`).join("")}</select></label></div>
      <div><button type="button" class="pill ghost rs">Reset</button></div>
    </div></div></div>`).join("");
  SEC.forEach(([k]) => bgRefresh(k)); msg("#bgMsg", "");
}
function bgRefresh(k) {
  const box = document.querySelector(`.bgsec[data-s="${k}"]`); if (!box) return;
  const t = bgTab[k], x = bgCur[k][t];
  box.querySelectorAll(".seg button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  const pv = box.querySelector(".bgprev"); pv.dataset.theme = t;
  pv.querySelector(".pvl").innerHTML = BG.wrap(bgCur[k], false);
  pv.querySelector(".pvs").textContent = (t === "light" ? "Light" : "Dark") + " preview";
  box.querySelector(".b").value = x.b; box.querySelector(".ob").textContent = x.b + "px";
  box.querySelector(".o").value = x.o; box.querySelector(".oo").textContent = x.o + "%";
  box.querySelector(".p").value = x.p; box.querySelector(".s").value = x.s;
  box.querySelector(".bgstat").textContent = x.u ? "Image set ✓" : "Default background";
  box.querySelector(".rm").hidden = !x.u;
}
const bgDirty = () => msg("#bgMsg", "Unsaved changes — press Save backgrounds");
async function bgShrink(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { if (f.size > 5 * 1024 * 1024) throw new Error("Image too large (max 5 MB)"); return f; }
  const bmp = await createImageBitmap(f), sc = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, f.type === "image/jpeg" ? "image/jpeg" : "image/webp", .85));
  return blob && blob.size < f.size ? blob : f;
}
$("#bgList").addEventListener("click", e => {
  const box = e.target.closest(".bgsec"); if (!box) return; const k = box.dataset.s;
  if (e.target.dataset.t) { bgTab[k] = e.target.dataset.t; bgRefresh(k); }
  else if (e.target.closest(".rm")) { bgCur[k][bgTab[k]].u = ""; bgRefresh(k); bgDirty(); }
  else if (e.target.closest(".rs")) { bgCur[k] = BG.parse("")[k]; bgRefresh(k); bgDirty(); }
});
$("#bgList").addEventListener("input", e => {
  const box = e.target.closest(".bgsec"); if (!box) return; const k = box.dataset.s, x = bgCur[k][bgTab[k]];
  if (e.target.classList.contains("b")) x.b = +e.target.value; else if (e.target.classList.contains("o")) x.o = +e.target.value; else return;
  bgRefresh(k); bgDirty();
});
$("#bgList").addEventListener("change", async e => {
  const box = e.target.closest(".bgsec"); if (!box) return; const k = box.dataset.s, t = bgTab[k], x = bgCur[k][t];
  if (e.target.classList.contains("p")) { x.p = e.target.value; bgRefresh(k); bgDirty(); }
  else if (e.target.classList.contains("s")) { x.s = e.target.value; bgRefresh(k); bgDirty(); }
  else if (e.target.classList.contains("f")) {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    const st = box.querySelector(".bgstat"); st.textContent = "Uploading…";
    try {
      const file = await bgShrink(f), ext = EXT[file.type] || "jpg";
      const path = `bg/${k}-${t}-${Date.now()}.${ext}`;
      const up = await sb.storage.from(BUCKET).upload(path, file, { cacheControl: "31536000", contentType: file.type || f.type });
      if (up.error) throw up.error;
      x.u = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; bgRefresh(k); bgDirty();
    } catch (err) { st.textContent = err.message || "Upload failed"; }
  }
});
$("#bgResetAll").onclick = () => { if (!confirm("Reset every section to the default background?")) return; bgCur = BG.parse(""); SEC.forEach(([k]) => bgRefresh(k)); bgDirty(); };
$("#bgSave").onclick = async () => {
  msg("#bgMsg", "Saving…"); $("#bgSave").disabled = true;
  try {
    const raw = JSON.stringify(bgCur), keep = new Set();
    SEC.forEach(([k]) => ["light", "dark"].forEach(t => bgCur[k][t].u && keep.add(bgCur[k][t].u)));
    const { error } = await sb.from("settings").upsert({ key: "bg", value: raw });
    if (error) throw error;
    for (const [k] of SEC) for (const t of ["light", "dark"]) { const u = bgSaved[k][t].u; if (u && !keep.has(u)) await rmFile(u); }
    bgSaved = BG.parse(raw); msg("#bgMsg", "Saved ✓");
  } catch (err) { msg("#bgMsg", err.message || "Save failed"); }
  $("#bgSave").disabled = false;
};

/* ---------- Hero image (Light / Dark) ---------- */
let hCur = { light: "", dark: "" }, hSaved = { light: "", dark: "" };
const H_DEF = "assets/hero.jpg";
function heroLoad(raw) {
  hCur = HERO.parse(raw); hSaved = HERO.parse(raw);
  $("#hgrid").innerHTML = ["dark", "light"].map(t => `<div class="hslot" data-t="${t}"><h3>${t === "dark" ? "Dark Mode" : "Light Mode"}</h3>
    <div class="hprev" data-theme="${t}"><img alt="" decoding="async"></div>
    <div class="ctl-row"><label class="fbtn pill ghost">Upload image<input type="file" class="hf" accept="image/*,.avif,.webp,.svg,.gif,.bmp,.heic,.heif,.tif,.tiff"></label><button type="button" class="pill ghost hrm">Remove</button><span class="bgstat"></span></div></div>`).join("");
  ["dark", "light"].forEach(hShow); msg("#hMsg", "");
}
function hShow(t) {
  const box = document.querySelector(`.hslot[data-t="${t}"]`); if (!box) return;
  const u = hCur[t], other = hCur[t === "dark" ? "light" : "dark"], src = u || other || H_DEF;
  box.querySelector("img").src = src;
  box.querySelector(".bgstat").textContent = u ? "Custom image ✓" : other ? "Using the other Mode's image" : "Default image";
  box.querySelector(".hrm").hidden = !u;
}
async function heroShrink(f) {
  if (/^image\/(svg\+xml|gif)$/.test(f.type)) { if (f.size > 5 * 1024 * 1024) throw new Error("Image too large (max 5 MB for SVG/GIF)"); return f; }
  let bmp; try { bmp = await createImageBitmap(f); } catch (e) { throw new Error("This browser cannot read that format. Please use JPG, PNG, WebP or AVIF (HEIC works in Safari)."); }
  const sc = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/webp", .86));
  return blob && blob.type === "image/webp" ? blob : await new Promise(r => c.toBlob(r, "image/png"));
}
$("#hgrid").addEventListener("change", async e => {
  if (!e.target.classList.contains("hf")) return;
  const box = e.target.closest(".hslot"), t = box.dataset.t, f = e.target.files[0]; e.target.value = ""; if (!f) return;
  const st = box.querySelector(".bgstat"); st.textContent = "Uploading…";
  try {
    const file = await heroShrink(f), ext = { "image/webp": "webp", "image/png": "png", "image/gif": "gif", "image/svg+xml": "svg" }[file.type] || "png";
    const path = `hero/${t}-${Date.now()}.${ext}`;
    const up = await sb.storage.from(BUCKET).upload(path, file, { cacheControl: "31536000", contentType: file.type || "image/png" });
    if (up.error) throw up.error;
    hCur[t] = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; ["dark", "light"].forEach(hShow); msg("#hMsg", "Unsaved changes — press Save images");
  } catch (err) { st.textContent = err.message || "Upload failed"; }
});
$("#hgrid").addEventListener("click", e => {
  const b = e.target.closest(".hrm"); if (!b) return; hCur[b.closest(".hslot").dataset.t] = ""; ["dark", "light"].forEach(hShow); msg("#hMsg", "Unsaved changes — press Save images");
});
$("#hResetAll").onclick = () => { if (!confirm("Go back to the default image for both Modes?")) return; hCur = { light: "", dark: "" }; ["dark", "light"].forEach(hShow); msg("#hMsg", "Unsaved changes — press Save images"); };
$("#hSave").onclick = async () => {
  msg("#hMsg", "Saving…"); $("#hSave").disabled = true;
  try {
    const raw = JSON.stringify(hCur);
    const { error } = await sb.from("settings").upsert({ key: "hero_img", value: raw });
    if (error) throw error;
    const keep = new Set([hCur.light, hCur.dark]);
    for (const t of ["light", "dark"]) { const u = hSaved[t]; if (u && !keep.has(u)) await rmFile(u); }
    hSaved = HERO.parse(raw); HERO.cache(raw); msg("#hMsg", "Saved ✓");
  } catch (err) { msg("#hMsg", err.message || "Save failed"); }
  $("#hSave").disabled = false;
};

/* ---------- Site colour (colour wheel) ---------- */
const SI_SW = ["#FF0000", "#FF6A00", "#FFC400", "#00C853", "#00BCD4", "#2979FF", "#7C4DFF", "#E91E63", "#9E9E9E"];
let siSaved = "", siCur = "";
$("#siSw").innerHTML = SI_SW.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join("");
(function drawWheel() {
  const cv = $("#siCanvas"), x = cv.getContext("2d"), N = cv.width, R = N / 2, img = x.createImageData(N, N);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const dx = px + .5 - R, dy = py + .5 - R, d = Math.hypot(dx, dy), i = (py * N + px) * 4;
    if (d > R) continue;
    const h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, hex = BRAND.hsvHex(h, Math.min(d / R, 1), 1), n = parseInt(hex.slice(1), 16);
    img.data[i] = n >> 16 & 255; img.data[i + 1] = n >> 8 & 255; img.data[i + 2] = n & 255; img.data[i + 3] = d > R - 1.2 ? Math.round((R - d) / 1.2 * 255) : 255;
  }
  x.putImageData(img, 0, 0);
})();
function siShow() {
  const hex = siCur || "#ff0000", [h, s] = BRAND.hexHsv(hex), r = s * 115, a = h * Math.PI / 180;
  const m = $("#siMark"); m.style.left = (115 + Math.cos(a) * r) + "px"; m.style.top = (115 + Math.sin(a) * r) + "px"; m.style.background = hex;
  if (document.activeElement !== $("#siHex")) $("#siHex").value = hex.toUpperCase();
  document.querySelectorAll("#siSw button").forEach(b => b.classList.toggle("on", b.dataset.c.toLowerCase() === hex.toLowerCase()));
  $("#siNote").textContent = siCur ? "" : "Default red theme";
}
function siSet(c, dirty) {
  if (c !== "" && !BRAND.ok(c)) return; siCur = c.toLowerCase(); BRAND.setSite(siCur); siShow(); lgShow();
  if (dirty) msg("#siMsg", "Unsaved changes — press Save color");
}
function siLoad(v) { siSaved = siCur = BRAND.ok(v) ? v.toLowerCase() : ""; BRAND.setSite(siCur); siShow(); msg("#siMsg", ""); }
function siteLoad(v) { siLoad(v); }
(function wheelEvents() {
  const w = $("#siWheel"); let drag = false;
  const pick = e => { const b = w.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2, R = b.width / 2;
    const h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; siSet(BRAND.hsvHex(h, Math.min(Math.hypot(dx, dy) / R, 1), 1), true); };
  w.addEventListener("pointerdown", e => { drag = true; w.setPointerCapture(e.pointerId); pick(e); });
  w.addEventListener("pointermove", e => { if (drag) pick(e); });
  w.addEventListener("pointerup", () => drag = false); w.addEventListener("pointercancel", () => drag = false);
})();
$("#siHex").addEventListener("input", e => { let v = e.target.value.trim(); if (v && v[0] !== "#") v = "#" + v; if (BRAND.ok(v)) siSet(v, true); });
$("#siHex").addEventListener("blur", siShow);
$("#siSw").addEventListener("click", e => { const b = e.target.closest("button"); if (b) siSet(b.dataset.c.toLowerCase() === "#ff0000" ? "" : b.dataset.c, true); });
$("#siReset").onclick = () => siSet("", true);
$("#siSave").onclick = async () => {
  msg("#siMsg", "Saving…"); $("#siSave").disabled = true;
  try {
    const { error } = await sb.from("settings").upsert({ key: "site_color", value: siCur });
    if (error) throw error;
    siSaved = siCur; BRAND.cacheSite(siCur); BRAND.cacheLogo(lgCur); msg("#siMsg", "Saved ✓");
  } catch (err) { msg("#siMsg", err.message || "Save failed"); }
  $("#siSave").disabled = false;
};

/* ---------- Logo colour ('' = follow the site colour) ---------- */
const LG_SW = ["#E53935", "#FF5252", "#FFFFFF", "#111111", "#FFC107", "#FF9800", "#2196F3", "#00BCD4", "#4CAF50", "#9C27B0", "#E91E63"];
let lgSaved = "", lgCur = "";
$("#lgSw").innerHTML = LG_SW.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join("");
async function lgFavDraw(c) {
  const cv = $("#lgFav"), x = cv.getContext("2d"), s = 64, r = 14; x.clearRect(0, 0, s, s);
  x.fillStyle = BRAND.lum(c) > .28 ? "#080102" : "#ffffff";
  x.beginPath(); x.moveTo(r, 0); x.arcTo(s, 0, s, s, r); x.arcTo(s, s, 0, s, r); x.arcTo(0, s, 0, 0, r); x.arcTo(0, 0, s, 0, r); x.fill();
  try {
    const m = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = "assets/logo-mask.png"; });
    const t = document.createElement("canvas"); t.width = t.height = s; const tx = t.getContext("2d"); tx.drawImage(m, 8, 8, s - 16, s - 16);
    tx.globalCompositeOperation = "source-in"; tx.fillStyle = c; tx.fillRect(0, 0, s, s); x.drawImage(t, 0, 0);
  } catch (e) {}
}
function lgShow() {
  const eff = lgCur || BRAND.autoLogo(BRAND.getSite());
  $("#lgColor").value = eff; if (document.activeElement !== $("#lgHex")) $("#lgHex").value = eff.toUpperCase();
  $("#lgA").style.setProperty("--logo", eff); $("#lgB").style.setProperty("--logo", eff);
  document.querySelectorAll("#lgSw button").forEach(b => b.classList.toggle("on", !!lgCur && b.dataset.c.toLowerCase() === lgCur));
  lgFavDraw(eff); const n = $("#lgNote"); if (n) n.textContent = lgCur ? "" : "Auto — follows the site color";
}
function lgSet(c, dirty) { if (c !== "" && !BRAND.ok(c)) return; lgCur = c.toLowerCase(); BRAND.setLogo(lgCur); lgShow(); if (dirty) msg("#lgMsg", "Unsaved changes — press Save logo"); }
function logoLoad(v) { lgSaved = lgCur = BRAND.ok(v) ? v.toLowerCase() : ""; BRAND.setLogo(lgCur); lgShow(); msg("#lgMsg", ""); }
$("#lgColor").addEventListener("input", e => lgSet(e.target.value, true));
$("#lgHex").addEventListener("input", e => { let v = e.target.value.trim(); if (v && v[0] !== "#") v = "#" + v; if (BRAND.ok(v)) lgSet(v, true); });
$("#lgHex").addEventListener("blur", lgShow);
$("#lgSw").addEventListener("click", e => { const b = e.target.closest("button"); if (b) lgSet(b.dataset.c, true); });
$("#lgReset").onclick = () => lgSet("", true);
$("#lgSave").onclick = async () => {
  msg("#lgMsg", "Saving…"); $("#lgSave").disabled = true;
  try {
    const { error } = await sb.from("settings").upsert({ key: "logo_color", value: lgCur });
    if (error) throw error;
    lgSaved = lgCur; BRAND.cacheLogo(lgCur); msg("#lgMsg", "Saved ✓");
  } catch (err) { msg("#lgMsg", err.message || "Save failed"); }
  $("#lgSave").disabled = false;
};

/* ---------- Personal info ---------- */
const PI_FIELDS = [["phone", "Mobile", "01914272768"], ["father", "Father's name", "Md. Belayet"], ["mother", "Mother's name", "Rashida Begum"], ["address", "Permanent address", "Badolkathi, Bashonda, Jalokathi, Jalokathi"],
  ["dob", "Date of birth", "23 October, 1997"], ["religion", "Religion", "Islam"], ["blood", "Blood group", "B(+)"], ["gender", "Gender", "Male"], ["nationality", "Nationality", "Bangladeshi (by birth)"]];
function piLoad(raw) {
  let s = {}; try { s = JSON.parse(raw || "{}") || {}; } catch (e) {}
  $("#piList").innerHTML = PI_FIELDS.map(([k, l, d]) => { const x = s[k] || {}, v = typeof x.v === "string" ? x.v : d, on = x.s === undefined ? true : !!x.s;
    return `<div class="pirow"><label>${l}<input data-k="${k}" value="${v.replace(/"/g, "&quot;")}" maxlength="160"></label><label class="piShow"><input type="checkbox" data-s="${k}" ${on ? "checked" : ""}> Show</label></div>`; }).join("");
  msg("#piMsg", "");
}
$("#piList").addEventListener("input", () => msg("#piMsg", "Unsaved changes — press Save"));
$("#piReset").onclick = () => { piLoad(""); msg("#piMsg", "Defaults restored — press Save"); };
$("#piSave").onclick = async () => {
  msg("#piMsg", "Saving…"); $("#piSave").disabled = true;
  try {
    const o = {}; PI_FIELDS.forEach(([k]) => { o[k] = { v: document.querySelector(`#piList [data-k="${k}"]`).value.trim(), s: document.querySelector(`#piList [data-s="${k}"]`).checked ? 1 : 0 }; });
    const { error } = await sb.from("settings").upsert({ key: "personal", value: JSON.stringify(o) });
    if (error) throw error; msg("#piMsg", "Saved ✓");
  } catch (err) { msg("#piMsg", err.message || "Save failed"); }
  $("#piSave").disabled = false;
};

/* ---------- Overview dashboard ---------- */
const D = { set: {} };
const dlines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
function dash() {
  const s = D.set || {}, p = items || [];
  $("#dProj").textContent = p.length; $("#dSvc").textContent = dlines(s.services).length; $("#dSkl").textContent = dlines(s.skills).length;
  $("#admName").textContent = s.name || "Admin";
  $("#dRecent").innerHTML = p.slice(0, 5).map(x => `<div class="rr"><b>${esc(x.title)}</b><span>${esc(x.category || "")}${x.client ? " · " + esc(x.client) : ""}</span></div>`).join("") || '<p class="bgstat">No projects yet. Add your first one.</p>';
  const content = [s.name, s.tagline, s.intro, s.bio, s.email, s.role, s.location, s.avail, s.stats, s.services, s.skills];
  const cP = Math.round(content.filter(v => String(v || "").trim()).length / content.length * 100), pP = Math.min(100, Math.round(p.length / 6 * 100));
  let links = []; try { links = JSON.parse(s.links || "[]"); } catch (e) {}
  const setup = [links.length > 0, !!s.hero_img, !!s.personal, !!(s.site_color || s.logo_color), !!String(s.ga4 || "").trim()], sP = Math.round(setup.filter(Boolean).length / setup.length * 100);
  const tot = Math.round((cP + pP + sP) / 3);
  [["bC", cP], ["bP", pP], ["bS", sP]].forEach(([k, v]) => { $("#" + k).style.width = v + "%"; $("#" + k + "p").textContent = v + "%"; });
  $("#dnFg").setAttribute("stroke-dasharray", (tot / 100 * 326.7).toFixed(1) + " 327"); $("#dnPct").textContent = tot + "%";
}
$("#panel").addEventListener("click", e => { const g = e.target.closest("[data-go]"); if (g) tab(g.dataset.go); });

/* ---------- Login page: glass stats cards (StatsCard) ---------- */
const ICONS = {
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  up: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>'
};
const svgI = (k, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
function StatsCard({ title, value, change, icon, gradient }) {
  return `<div class="glass-card"><div class="gc-row"><div><p class="gc-t">${esc(title)}</p><h2 class="gc-v" data-n="${+value || 0}">0</h2>
    <p class="gc-c${change.up ? "" : " flat"}">${change.up ? svgI("up", 16) : ""} ${esc(change.text)}</p></div><div class="gc-i" style="background:${gradient}">${svgI(icon, 22)}</div></div></div>`;
}
async function loginStats() {
  const box = $("#liCards"); if (!box) return;
  let rows = [], services = [];
  try { const r = await sb.from("projects").select("id,client,created_at").order("created_at", { ascending: false }); rows = (r && r.data) || []; } catch (e) {}
  try { const r = await sb.from("settings").select("*"); services = dlines(((r && r.data) || []).find(x => x.key === "services")?.value); } catch (e) {}
  const month = Date.now() - 30 * 864e5, recent = rows.filter(p => p.created_at && new Date(p.created_at).getTime() >= month);
  const clients = new Set(rows.map(p => (p.client || "").trim().toLowerCase()).filter(Boolean)), newClients = new Set(recent.map(p => (p.client || "").trim().toLowerCase()).filter(Boolean));
  const ch = (n, word) => n > 0 ? { up: true, text: `+${n} ${word} this month` } : { up: false, text: "No new this month" };
  box.innerHTML = [
    StatsCard({ title: "Projects", value: rows.length, change: ch(recent.length, "new"), icon: "bag", gradient: "linear-gradient(135deg,var(--c3),var(--c4))" }),
    StatsCard({ title: "Clients", value: clients.size, change: ch(newClients.size, "new"), icon: "users", gradient: "linear-gradient(135deg,var(--c4),var(--c5))" }),
    StatsCard({ title: "Services", value: services.length, change: { up: false, text: "Listed on your site" }, icon: "layers", gradient: "linear-gradient(135deg,var(--c2),var(--c4))" })
  ].join("");
  box.querySelectorAll("[data-n]").forEach(el => { const n = +el.dataset.n, t0 = performance.now(); (function step(t) { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0); });
}
init();
