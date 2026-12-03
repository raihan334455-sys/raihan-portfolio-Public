const fixUrl = u => { u = String(u || "").trim(); if (!/\s|%20/.test(u)) return u; const m = u.match(/https?:?\/\/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[\/?#][^\s]*)?/gi); return m ? m[m.length - 1].replace(/^(https?):?\/\//i, "$1://") : u; };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const msg = (s, t) => $(s).textContent = t || "";
const BUCKET = "media", KEYS = ["name", "tagline", "intro", "bio", "email", "role", "location", "avail", "stats", "services", "skills"];
let sb, items = [], editId = null;

function show(on) {
  $("#login").hidden = on; $("#panel").hidden = !on; $("#logout").hidden = !on;
  if (on) { loadSettings(); loadProjects(); tab(location.hash.slice(1)); }
}
async function init() {
  if (!CFG.ok) { msg("#loginMsg", "Add your Supabase URL and key in js/config.js first."); return; }
  sb = supabase.createClient(CFG.url, CFG.key);
  const { data: { session } } = await sb.auth.getSession();
  show(!!session);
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
  bgLoad(set.bg); logoLoad(set.logo_color);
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
  items = data || [];
  $("#list").innerHTML = items.map(p => `<div class="row"><div class="l">${
    p.media_type === "video" ? `<video src="${esc(p.media_url)}" muted></video>` : p.media_url ? `<img src="${esc(p.media_url)}" alt="">` : ""
  }<span><b>${esc(p.title)}</b><br><small>${esc(p.category)}</small></span></div><span><button data-e="${p.id}">Edit</button><button class="del" data-d="${p.id}">Delete</button></span></div>`).join("") || "<p>No projects yet.</p>";
}
async function rmFile(url) {
  const p = url && url.split("/" + BUCKET + "/")[1];
  if (p) await sb.storage.from(BUCKET).remove([decodeURIComponent(p)]);
}
function reset() {
  editId = null; $("#pForm").reset(); $("#pTitle").textContent = "Add Project"; $("#pReset").hidden = true;
}
$("#pReset").onclick = reset;
$("#pForm").onsubmit = async e => {
  e.preventDefault(); $("#pSave").disabled = true; msg("#pMsg", "Saving…");
  try {
    const rec = { title: $("#title").value.trim(), category: $("#category").value.trim() || "General", client: $("#client").value.trim(), description: $("#desc").value.trim(), url: fixUrl($("#purl").value) };
    const f = $("#file").files[0];
    if (f) {
      const path = Date.now() + "-" + f.name.replace(/[^\w.-]/g, "_");
      const up = await sb.storage.from(BUCKET).upload(path, f, { cacheControl: "31536000" });
      if (up.error) throw up.error;
      rec.media_url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      rec.media_type = f.type.startsWith("video") ? "video" : "image";
      if (editId) await rmFile(items.find(x => x.id === editId)?.media_url);
    }
    const { error } = editId ? await sb.from("projects").update(rec).eq("id", editId) : await sb.from("projects").insert(rec);
    if (error) throw error;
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
    $("#pTitle").textContent = "Edit Project"; $("#pReset").hidden = false; scrollTo({ top: 0, behavior: "smooth" });
  }
  if (dl && confirm("Delete this project?")) {
    const p = items.find(x => x.id === dl); await rmFile(p?.media_url);
    await sb.from("projects").delete().eq("id", dl); loadProjects();
  }
};

/* ---------- Tabs ---------- */
function tab(t) {
  if (!["content", "projects", "bg", "logo"].includes(t)) t = "content";
  document.querySelectorAll(".card[data-tab]").forEach(e => e.hidden = e.dataset.tab !== t);
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  try { history.replaceState(null, "", "#" + t); } catch (e) {}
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

/* ---------- Logo colour ---------- */
const LG_SW = ["#E53935", "#FF5252", "#FFFFFF", "#111111", "#FFC107", "#FF9800", "#2196F3", "#00BCD4", "#4CAF50", "#9C27B0", "#E91E63"];
let lgSaved = BRAND.DEF, lgCur = BRAND.DEF;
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
  $("#lgColor").value = lgCur; if (document.activeElement !== $("#lgHex")) $("#lgHex").value = lgCur.toUpperCase();
  $("#lgA").style.setProperty("--logo", lgCur); $("#lgB").style.setProperty("--logo", lgCur);
  document.querySelectorAll("#lgSw button").forEach(b => b.classList.toggle("on", b.dataset.c.toLowerCase() === lgCur.toLowerCase()));
  lgFavDraw(lgCur);
}
function lgSet(c, dirty) { if (!BRAND.ok(c)) return; lgCur = c.toLowerCase(); lgShow(); if (dirty) msg("#lgMsg", "Unsaved changes — press Save logo"); }
function logoLoad(v) { lgSaved = lgCur = BRAND.ok(v) ? v.toLowerCase() : BRAND.DEF; lgShow(); msg("#lgMsg", ""); }
$("#lgColor").addEventListener("input", e => lgSet(e.target.value, true));
$("#lgHex").addEventListener("input", e => { let v = e.target.value.trim(); if (v && v[0] !== "#") v = "#" + v; if (BRAND.ok(v)) lgSet(v, true); });
$("#lgHex").addEventListener("blur", () => { $("#lgHex").value = lgCur.toUpperCase(); });
$("#lgSw").addEventListener("click", e => { const b = e.target.closest("button"); if (b) lgSet(b.dataset.c, true); });
$("#lgReset").onclick = () => lgSet(BRAND.DEF, true);
$("#lgSave").onclick = async () => {
  msg("#lgMsg", "Saving…"); $("#lgSave").disabled = true;
  try {
    const { error } = await sb.from("settings").upsert({ key: "logo_color", value: lgCur });
    if (error) throw error;
    lgSaved = lgCur; BRAND.cache(lgCur === BRAND.DEF ? "" : lgCur); BRAND.apply(lgCur); msg("#lgMsg", "Saved ✓");
  } catch (err) { msg("#lgMsg", err.message || "Save failed"); }
  $("#lgSave").disabled = false;
};
init();
