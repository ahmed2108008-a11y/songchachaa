function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function formatDateHuman(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return iso;
  }
}

function $(sel, root = document) {
  return root.querySelector(sel);
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, String(v));
  }
  for (const child of children) node.append(child);
  return node;
}

function setAccentFromData(data) {
  const accent = data?.theme?.accent;
  if (typeof accent === "string" && accent.trim()) {
    document.documentElement.style.setProperty("--accent", accent.trim());
  }
}

let builderEditingIndex = -1;
let builderAddButton = null;

function burstHearts({ count = 12, x = window.innerWidth / 2, y = window.innerHeight / 2 } = {}) {
  const layer = document.querySelector(".hearts");
  if (!layer) return;

  for (let i = 0; i < count; i++) {
    const size = clamp(12 + Math.random() * 22, 12, 34);
    const left = clamp(x + (Math.random() * 260 - 130), 0, window.innerWidth);
    const top = clamp(y + (Math.random() * 90 - 30), 0, window.innerHeight);
    const dur = 2200 + Math.random() * 2200;
    const delay = Math.random() * 260;

    const heart = el("div", { class: "heart" });
    heart.style.left = `${left}px`;
    heart.style.top = `${top}px`;
    heart.style.fontSize = `${size}px`;
    heart.style.animationDuration = `${dur}ms`;
    heart.style.animationDelay = `${delay}ms`;
    heart.textContent = Math.random() > 0.6 ? "💗" : (Math.random() > 0.3 ? "💖" : "💕");

    layer.append(heart);
    window.setTimeout(() => heart.remove(), dur + delay + 100);
  }
}

async function loadData({ allowLocalFallback = true } = {}) {
  try {
    const res = await fetch("./data.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    if (!allowLocalFallback) throw e;
    const raw = localStorage.getItem("fourMonths:data");
    if (raw) return JSON.parse(raw);
    throw e;
  }
}

function openModal({ title, src, alt }) {
  const modal = $("#modal");
  const img = $("#modalImg");
  const t = $("#modalTitle");
  if (!modal || !img || !t) return;
  t.textContent = title || "Photo";
  img.src = src;
  img.alt = alt || "Photo";
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  const modal = $("#modal");
  const img = $("#modalImg");
  if (!modal || !img) return;
  modal.classList.remove("open");
  img.src = "";
  document.body.style.overflow = "";
}

function mountModalBehavior() {
  const modal = $("#modal");
  const closeBtn = $("#modalClose");
  if (!modal) return;
  closeBtn?.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

function renderPreview(data) {
  setAccentFromData(data);

  const titleEl = $("#brandTitle");
  const subEl = $("#brandSub");
  if (titleEl) titleEl.textContent = data?.title || "Our 4 Months";
  if (subEl) subEl.textContent = data?.subtitle || "A tiny love timeline.";

  const mainTitle = $("#heroTitle");
  const mainLead = $("#heroLead");
  if (mainTitle) {
    const from = data?.couple?.fromName || "You";
    const to = data?.couple?.toName || "My Love";
    mainTitle.innerHTML = `For <span style="color:var(--accent)">${to}</span>, from <span style="color:var(--gold)">${from}</span>`;
  }
  if (mainLead) mainLead.textContent = "Tap a photo to open it, and tap the heart to send a little love.";

  const timeline = $("#timeline");
  if (!timeline) return;
  timeline.innerHTML = "";

  const moments = Array.isArray(data?.moments) ? data.moments : [];
  moments
    .slice()
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))
    .forEach((m, idx) => {
      const src = m?.image?.src || "";
      const alt = m?.image?.alt || m?.caption || `Moment ${idx + 1}`;
      const dateISO = m?.date || "";

      const photoBtn = el("button", {
        class: "btn",
        style: "padding:0;border-radius:16px;display:block;width:100%;border:none;background:transparent",
        onclick: () => {
          burstHearts({ count: 9, x: window.innerWidth * 0.35, y: window.innerHeight * 0.35 });
          openModal({ title: formatDateHuman(dateISO), src, alt });
        }
      }, [
        el("img", { src, alt, loading: "lazy" })
      ]);

      const heart = el("button", {
        class: "btn small heart-btn",
        type: "button",
        onclick: (e) => {
          const r = e.currentTarget.getBoundingClientRect();
          burstHearts({ count: 16, x: r.left + r.width / 2, y: r.top + r.height / 2 });
          e.currentTarget.textContent = "Sent 💗";
          window.setTimeout(() => (e.currentTarget.textContent = "Send a heart"), 1400);
        }
      }, [document.createTextNode("Send a heart")]);

      const moment = el("div", { class: "moment" }, [
        el("div", { class: "photo" }, [photoBtn]),
        el("div", { class: "meta" }, [
          el("div", { class: "date" }, [
            el("span", { class: "chip", text: formatDateHuman(dateISO) })
          ]),
          el("div", { class: "caption", text: m?.caption || "" }),
          el("div", { class: "actions" }, [
            heart,
            el("span", { class: "tiny", text: "Tip: click the photo for full view." })
          ])
        ])
      ]);

      timeline.append(moment);
    });

  const noteTitle = $("#noteTitle");
  const noteMsg = $("#noteMessage");
  if (noteTitle) noteTitle.textContent = data?.finalNote?.title || "Happy 4 Months";
  if (noteMsg) noteMsg.textContent = data?.finalNote?.message || "";
}

function initWelcome() {
  const startBtn = $("#startBtn");
  startBtn?.addEventListener("click", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    burstHearts({ count: 22, x: r.left + r.width / 2, y: r.top + r.height / 2 });
    window.setTimeout(() => (window.location.href = "./preview.html"), 480);
  });

  const secretBtn = $("#editBtn");
  secretBtn?.addEventListener("click", () => (window.location.href = "./builder.html"));

  window.addEventListener("pointerdown", (e) => {
    burstHearts({ count: 6, x: e.clientX, y: e.clientY });
  });
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function sanitizeMoment(m) {
  const date = String(m?.date || "").slice(0, 10);
  const caption = String(m?.caption || "").trim();
  const src = String(m?.image?.src || "").trim();
  const alt = String(m?.image?.alt || caption || "Photo").trim();
  if (!date || !caption || !src) return null;
  return {
    date,
    caption,
    image: { type: "url", src, alt }
  };
}

function defaultBuilderData() {
  return {
    title: "Our 4 Months",
    subtitle: "Four months of you — my favorite story.",
    couple: { fromName: "You", toName: "My Love" },
    theme: { accent: "#ff4d8d" },
    moments: [],
    finalNote: {
      title: "Happy 4 Months",
      message: "Write your final message here."
    }
  };
}

function loadBuilderData() {
  const raw = localStorage.getItem("fourMonths:data");
  if (!raw) return defaultBuilderData();
  try {
    const parsed = JSON.parse(raw);
    // We only persist lightweight meta info; moments default to [] on load.
    return { ...defaultBuilderData(), ...parsed, moments: [] };
  } catch {
    return defaultBuilderData();
  }
}

function saveBuilderData(data) {
  try {
    // Store only header/meta so localStorage doesn't explode with big photos.
    const { moments, ...rest } = data || {};
    localStorage.setItem("fourMonths:data", JSON.stringify(rest, null, 2));
  } catch (e) {
    console.warn("Could not save to localStorage:", e);
  }
}

function renderBuilder(data) {
  setAccentFromData(data);

  $("#bTitle").value = data.title || "";
  $("#bSubtitle").value = data.subtitle || "";
  $("#bFrom").value = data?.couple?.fromName || "";
  $("#bTo").value = data?.couple?.toName || "";
  $("#bAccent").value = data?.theme?.accent || "#ff4d8d";
  $("#bFinalTitle").value = data?.finalNote?.title || "";
  $("#bFinalMessage").value = data?.finalNote?.message || "";

  const list = $("#listCards");
  list.innerHTML = "";

  const moments = data.moments || [];
  moments.forEach((m, i) => {
    const src = m?.image?.src || "";
    const item = el("div", { class: "item" }, [
      el("div", { class: "thumb" }, [el("img", { src, alt: m?.image?.alt || "Photo", loading: "lazy" })]),
      el("div", { class: "main" }, [
        el("div", { class: "d", text: formatDateHuman(m?.date || "") }),
        el("div", { class: "cap", text: m?.caption || "" })
      ]),
      el("div", { class: "controls" }, [
        el("button", {
          class: "btn small",
          type: "button",
          onclick: () => {
            builderEditingIndex = i;
            $("#mDate").value = m?.date || "";
            $("#mCaption").value = m?.caption || "";
            const src = m?.image?.src || "";
            $("#mUrl").value = src.startsWith("data:") ? "" : src;
            $("#mFile").value = "";
            if (builderAddButton) {
              builderAddButton.textContent = "Update moment";
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, [document.createTextNode("Edit")]),
        el("button", {
          class: "btn small",
          type: "button",
          onclick: () => {
            if (i <= 0) return;
            const next = data.moments.slice();
            [next[i - 1], next[i]] = [next[i], next[i - 1]];
            data.moments = next;
            saveBuilderData(data);
            renderBuilder(data);
          }
        }, [document.createTextNode("Up")]),
        el("button", {
          class: "btn small",
          type: "button",
          onclick: () => {
            if (i >= data.moments.length - 1) return;
            const next = data.moments.slice();
            [next[i + 1], next[i]] = [next[i], next[i + 1]];
            data.moments = next;
            saveBuilderData(data);
            renderBuilder(data);
          }
        }, [document.createTextNode("Down")]),
        el("button", {
          class: "btn small heart-btn",
          type: "button",
          onclick: () => {
            const next = data.moments.slice();
            next.splice(i, 1);
            data.moments = next;
            if (builderEditingIndex === i) {
              builderEditingIndex = -1;
              if (builderAddButton) builderAddButton.textContent = "Add moment";
            }
            saveBuilderData(data);
            renderBuilder(data);
          }
        }, [document.createTextNode("Delete")])
      ])
    ]);

    list.append(item);
  });

  $("#countMoments").textContent = `${moments.length} moment${moments.length === 1 ? "" : "s"}`;
}

function initBuilder() {
  let data = loadBuilderData();
  renderBuilder(data);

  builderEditingIndex = -1;
  builderAddButton = $("#addMoment");

  const syncHeader = () => {
    data.title = $("#bTitle").value.trim() || "Our 4 Months";
    data.subtitle = $("#bSubtitle").value.trim() || "";
    data.couple = {
      fromName: $("#bFrom").value.trim() || "You",
      toName: $("#bTo").value.trim() || "My Love"
    };
    data.theme = { accent: $("#bAccent").value.trim() || "#ff4d8d" };
    data.finalNote = {
      title: $("#bFinalTitle").value.trim() || "Happy 4 Months",
      message: $("#bFinalMessage").value.trim() || ""
    };
    saveBuilderData(data);
    setAccentFromData(data);
  };

  ["bTitle","bSubtitle","bFrom","bTo","bAccent","bFinalTitle","bFinalMessage"].forEach((id) => {
    $("#" + id).addEventListener("input", syncHeader);
  });

  $("#addMoment").addEventListener("click", async () => {
    const date = $("#mDate").value;
    const caption = $("#mCaption").value.trim();
    const url = $("#mUrl").value.trim();
    const file = $("#mFile").files?.[0] || null;

    let src = url;
    if (!src && file) {
      src = await readFileAsDataURL(file);
    }
    const next = sanitizeMoment({ date, caption, image: { src, alt: caption } });
    if (!next) {
      burstHearts({ count: 10 });
      alert("Please fill: date + caption + a photo (URL or file).");
      return;
    }

    if (builderEditingIndex >= 0 && builderEditingIndex < (data.moments || []).length) {
      const updated = data.moments.slice();
      updated[builderEditingIndex] = next;
      data.moments = updated.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
      builderEditingIndex = -1;
      if (builderAddButton) builderAddButton.textContent = "Add moment";
    } else {
      data.moments = [...(data.moments || []), next]
        .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    }

    saveBuilderData(data);
    renderBuilder(data);
    burstHearts({ count: 18 });

    $("#mCaption").value = "";
    $("#mUrl").value = "";
    $("#mFile").value = "";
  });

  $("#exportJson").addEventListener("click", () => {
    syncHeader();
    downloadText("data.json", JSON.stringify(data, null, 2));
    burstHearts({ count: 22 });
  });

  $("#importJson").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = JSON.parse(text);
    data = { ...defaultBuilderData(), ...parsed, moments: Array.isArray(parsed?.moments) ? parsed.moments : [] };
    saveBuilderData(data);
    renderBuilder(data);
    burstHearts({ count: 20 });
    e.target.value = "";
  });

  $("#openPreview").addEventListener("click", () => {
    syncHeader();
    window.location.href = "./preview.html?source=local";
  });

  $("#resetLocal").addEventListener("click", () => {
    if (!confirm("Reset local builder data?")) return;
    data = defaultBuilderData();
    saveBuilderData(data);
    renderBuilder(data);
    builderEditingIndex = -1;
    if (builderAddButton) builderAddButton.textContent = "Add moment";
  });

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("input,textarea,button,label,select")) return;
    burstHearts({ count: 4, x: e.clientX, y: e.clientY });
  });
}

async function initPreview() {
  mountModalBehavior();

  // Always use data.json on disk for the preview.
  const data = await loadData({ allowLocalFallback: false });
  renderPreview(data);

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button,a,input,textarea,label,select")) return;
    burstHearts({ count: 7, x: e.clientX, y: e.clientY });
  });
}

window.FourMonths = {
  initWelcome,
  initBuilder,
  initPreview,
  burstHearts
};

