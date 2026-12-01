const $ = selector => document.querySelector(selector);

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

const msg = (selector, text) => {
  const element = $(selector);
  if (element) element.textContent = text || "";
};

const BUCKET = "media";

const KEYS = [
  "name", "tagline", "intro", "bio", "email",
  "role", "location", "avail", "stats",
  "services", "skills"
];

let sb = null;
let items = [];
let editId = null;
let busy = false;

// ===============================
// INITIALIZATION
// ===============================

function show(isLoggedIn) {
  $("#login").hidden = isLoggedIn;
  $("#panel").hidden = !isLoggedIn;
  $("#logout").hidden = !isLoggedIn;

  if (isLoggedIn) {
    loadSettings();
    loadProjects();
  }
}

async function init() {
  try {
    if (!window.CFG || !CFG.ok) {
      msg("#loginMsg", "Check Supabase URL and key in js/config.js");
      return;
    }

    if (!window.supabase?.createClient) {
      msg("#loginMsg", "Supabase library could not load.");
      return;
    }

    sb = window.supabase.createClient(CFG.url, CFG.key);

    const { data, error } = await sb.auth.getSession();

    if (error) throw error;

    show(!!data.session);

    sb.auth.onAuthStateChange((event, session) => {
      show(!!session);
    });

  } catch (error) {
    console.error("Initialization error:", error);
    msg("#loginMsg", error.message);
  }
}

// ===============================
// LOGIN / LOGOUT
// ===============================

$("#loginForm").onsubmit = async event => {
  event.preventDefault();

  if (!sb) return;

  msg("#loginMsg", "Logging in...");

  try {
    const { error } = await sb.auth.signInWithPassword({
      email: $("#em").value.trim(),
      password: $("#pw").value
    });

    if (error) throw error;

    msg("#loginMsg", "Login successful!");

  } catch (error) {
    msg("#loginMsg", error.message);
  }
};

$("#logout").onclick = async () => {
  if (!sb) return;

  const { error } = await sb.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  show(false);
};

// ===============================
// WEBSITE SETTINGS
// ===============================

function addRow(label = "", url = "") {
  const div = document.createElement("div");

  div.className = "row lrow";

  div.innerHTML = `
    <input class="ll"
      style="flex:1"
      placeholder="Label (Facebook)"
      value="${esc(label)}">

    <input class="lu"
      style="flex:2"
      placeholder="https://..."
      value="${esc(url)}">

    <button type="button" class="del">✕</button>
  `;

  $("#linkList").append(div);
}

$("#addLink").onclick = () => addRow();

$("#linkList").onclick = event => {
  if (event.target.classList.contains("del")) {
    event.target.closest(".lrow").remove();
  }
};

async function loadSettings() {
  try {
    const { data, error } = await sb
      .from("settings")
      .select("*");

    if (error) throw error;

    const settings = Object.fromEntries(
      (data || []).map(row => [row.key, row.value])
    );

    KEYS.forEach(key => {
      const element = $("#s_" + key);

      if (element) {
        element.value = settings[key] || "";
      }
    });

    let links = [];

    try {
      links = JSON.parse(settings.links || "[]");
    } catch (error) {
      console.warn("Invalid links JSON:", error);
    }

    if (!links.length && settings.links === undefined) {
      [
        ["Instagram", settings.instagram],
        ["Behance", settings.behance]
      ].forEach(([label, url]) => {
        if (url) links.push({ label, url });
      });
    }

    $("#linkList").innerHTML = "";

    links.forEach(link => {
      addRow(link.label, link.url);
    });

  } catch (error) {
    console.error("Settings loading error:", error);
    msg("#sMsg", error.message);
  }
}

$("#saveS").onclick = async event => {
  event.preventDefault();

  const button = $("#saveS");
  button.disabled = true;

  try {
    const rows = KEYS.map(key => ({
      key,
      value: $("#s_" + key).value.trim()
    }));

    const links = [
      ...document.querySelectorAll(".lrow")
    ].map(row => ({
      label: row.querySelector(".ll").value.trim(),
      url: row.querySelector(".lu").value.trim()
    })).filter(link => link.label && link.url);

    rows.push({
      key: "links",
      value: JSON.stringify(links)
    });

    const { error } = await sb
      .from("settings")
      .upsert(rows, { onConflict: "key" });

    if (error) throw error;

    msg("#sMsg", "Website content saved ✓");

  } catch (error) {
    console.error("Settings save error:", error);
    msg("#sMsg", error.message);
  }

  button.disabled = false;
};

// ===============================
// LOAD ALL PROJECTS
// ===============================

async function loadProjects() {
  const list = $("#list");

  list.innerHTML = "<p>Loading projects...</p>";

  try {
    const { data, error } = await sb
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    items = data || [];

    if (!items.length) {
      list.innerHTML = "<p>No projects found in database.</p>";
      return;
    }

    list.innerHTML = items.map(project => `
      <div class="row">
        <div class="l">

          ${
            project.media_type === "video"
              ? `<video src="${esc(project.media_url)}"
                   muted playsinline controls></video>`

              : project.media_url
                ? `<img src="${esc(project.media_url)}"
                     alt="${esc(project.title)}">`

                : ""
          }

          <span>
            <b>${esc(project.title)}</b><br>
            <small>${esc(project.category)}</small>
          </span>

        </div>

        <span>
          <button type="button"
            data-e="${esc(project.id)}">Edit</button>

          <button type="button"
            class="del"
            data-d="${esc(project.id)}">Delete</button>
        </span>
      </div>
    `).join("");

    msg("#pMsg", `${items.length} projects loaded ✓`);

  } catch (error) {
    console.error("Project loading error:", error);

    list.innerHTML = `
      <p style="color:#ff7777">
        Failed to load projects: ${esc(error.message)}
      </p>
    `;
  }
}

// ===============================
// RESET PROJECT FORM
// ===============================

function reset() {
  editId = null;

  $("#pForm").reset();

  $("#pTitle").textContent = "Add Project";
  $("#pSave").textContent = "Save project";
  $("#pReset").hidden = true;

  msg("#pMsg", "");
}

$("#pReset").onclick = reset;

// ===============================
// ADD / EDIT PROJECT
// ===============================

$("#pForm").onsubmit = async event => {
  event.preventDefault();

  if (busy) return;

  busy = true;

  const button = $("#pSave");

  button.disabled = true;

  msg("#pMsg", "Saving project...");

  try {
    const record = {
      title: $("#title").value.trim(),
      category: $("#category").value.trim() || "General",
      client: $("#client").value.trim(),
      description: $("#desc").value.trim(),
      url: $("#purl").value.trim()
    };

    const file = $("#file").files[0];

    // Preserve old media when editing without a new file.
    const oldProject = editId
      ? items.find(project => String(project.id) === String(editId))
      : null;

    if (oldProject) {
      record.media_url = oldProject.media_url;
      record.media_type = oldProject.media_type;
    }

    let uploadedPath = null;

    if (file) {
      const path =
        Date.now() + "-" +
        file.name.replace(/[^\w.-]/g, "_");

      const { error: uploadError } = await sb
        .storage
        .from(BUCKET)
        .upload(path, file, {
          cacheControl: "31536000",
          upsert: false
        });

      if (uploadError) throw uploadError;

      uploadedPath = path;

      record.media_url = sb
        .storage
        .from(BUCKET)
        .getPublicUrl(path)
        .data.publicUrl;

      record.media_type = file.type.startsWith("video")
        ? "video"
        : "image";
    }

    let result;

    if (editId) {
      result = await sb
        .from("projects")
        .update(record)
        .eq("id", editId)
        .select();
    } else {
      result = await sb
        .from("projects")
        .insert(record)
        .select();
    }

    if (result.error) {
      // Avoid leaving an unused uploaded file.
      if (uploadedPath) {
        await sb.storage.from(BUCKET).remove([uploadedPath]);
      }

      throw result.error;
    }

    // Remove old media only after successful database update.
    if (file && oldProject?.media_url) {
      await rmFile(oldProject.media_url);
    }

    reset();

    await loadProjects();

    msg("#pMsg", "Project saved successfully ✓");

  } catch (error) {
    console.error("Project save error:", error);
    msg("#pMsg", error.message);

  } finally {
    busy = false;
    button.disabled = false;
  }
};

// ===============================
// EDIT PROJECT
// ===============================

$("#list").onclick = async event => {
  const editButton = event.target.closest("[data-e]");
  const deleteButton = event.target.closest("[data-d]");

  if (editButton) {
    const project = items.find(
      item => String(item.id) === editButton.dataset.e
    );

    if (!project) return;

    editId = project.id;

    $("#title").value = project.title || "";
    $("#category").value = project.category || "";
    $("#client").value = project.client || "";
    $("#desc").value = project.description || "";
    $("#purl").value = project.url || "";

    $("#pTitle").textContent = "Edit Project";
    $("#pSave").textContent = "Update project";
    $("#pReset").hidden = false;

    scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // =============================
  // DELETE PROJECT
  // =============================

  if (deleteButton) {
    const id = deleteButton.dataset.d;

    if (!confirm(
      "Are you sure you want to delete this project?"
    )) return;

    try {
      const project = items.find(
        item => String(item.id) === id
      );

      if (!project) return;

      const { error } = await sb
        .from("projects")
        .delete()
        .eq("id", id);

      if (error) throw error;

      // Remove media only after database deletion succeeds.
      if (project.media_url) {
        await rmFile(project.media_url);
      }

      await loadProjects();

      msg("#pMsg", "Project deleted successfully.");

    } catch (error) {
      console.error("Project delete error:", error);
      msg("#pMsg", error.message);
    }
  }
};

// ===============================
// REMOVE STORAGE FILE
// ===============================

async function rmFile(url) {
  if (!url) return;

  try {
    const marker = "/" + BUCKET + "/";
    const index = url.indexOf(marker);

    if (index === -1) return;

    const path = decodeURIComponent(
      url.substring(index + marker.length)
    );

    const { error } = await sb
      .storage
      .from(BUCKET)
      .remove([path]);

    if (error) {
      console.warn("Storage cleanup failed:", error.message);
    }

  } catch (error) {
    console.warn("Storage cleanup error:", error);
  }
}

// ===============================
// START
// ===============================

init();
