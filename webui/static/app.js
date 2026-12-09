const $ = (id) => document.getElementById(id);

const promptEl = $("prompt");
const sizePresetEl = $("sizePreset");
const sizeCustomEl = $("sizeCustom");
const framesPresetEl = $("framesPreset");
const framesCustomEl = $("framesCustom");
const seedPresetEl = $("seedPreset");
const seedCustomEl = $("seedCustom");
const audioEl = $("audio");
const generateBtn = $("generate");
const statusText = $("statusText");
const progressBar = $("progressBar");
const historyList = $("historyList");
const historyCount = $("historyCount");

function bindCustomToggle(selectEl, inputEl) {
  const sync = () => {
    const isCustom = selectEl.value === "__custom__";
    inputEl.classList.toggle("hidden", !isCustom);
    if (isCustom) inputEl.focus();
  };
  selectEl.addEventListener("change", sync);
  sync();
}

function readComboValue(selectEl, inputEl, fallback) {
  if (selectEl.value === "__custom__") {
    const raw = inputEl.value.trim();
    return raw === "" ? fallback : raw;
  }
  return selectEl.value;
}

bindCustomToggle(sizePresetEl, sizeCustomEl);
bindCustomToggle(framesPresetEl, framesCustomEl);
bindCustomToggle(seedPresetEl, seedCustomEl);

let pollTimer = null;
let lastBusy = false;

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatTime(ts) {
  if (!ts) return "-";
  const d = new Date(ts * 1000);
  return d.toLocaleString("zh-CN", { hour12: false });
}

function setBusyUI(busy, message, isError = false) {
  generateBtn.disabled = !!busy;
  statusText.textContent = message;
  statusText.classList.toggle("busy", !!busy);
  statusText.classList.toggle("error", !!isError && !busy);
  progressBar.classList.toggle("indeterminate", !!busy);
  if (!busy) progressBar.style.width = "0%";
}

function statusLabel(status) {
  if (status === "running") return "生成中";
  if (status === "done") return "完成";
  if (status === "error") return "失败";
  return status || "未知";
}

function itemSignature(item) {
  return JSON.stringify([
    item.id,
    item.status,
    item.video_url || "",
    item.elapsed_s ?? null,
    item.error || "",
    item.size || "",
    item.frames ?? null,
    item.seed ?? null,
  ]);
}

function buildHistoryCard(item) {
  const media =
    item.status === "done" && item.video_url
      ? `<video controls playsinline preload="metadata" src="${escapeHtml(item.video_url)}"></video>`
      : `<div class="placeholder">${item.status === "running" ? "渲染中…" : "暂无预览"}</div>`;

  const errorBlock = item.error
    ? `<p class="error-text">${escapeHtml(item.error)}</p>`
    : "";

  const actions = [];
  if (item.video_url) {
    actions.push(
      `<a href="${escapeHtml(item.video_url)}" download="${escapeHtml(item.filename || "out.mp4")}">下载</a>`
    );
  }
  if (item.status !== "running") {
    actions.push(`<button type="button" data-delete="${escapeHtml(item.id)}">删除</button>`);
  }

  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <article class="history-item" data-id="${escapeHtml(item.id)}">
      ${media}
      <div class="meta">
        <div class="meta-top">
          <span class="badge ${escapeHtml(item.status || "")}">${statusLabel(item.status)}</span>
          <span class="badge">${escapeHtml(item.size || "-")}</span>
          <span class="badge">${escapeHtml(String(item.frames ?? "-"))} 帧</span>
          <span class="badge">seed ${escapeHtml(String(item.seed ?? "-"))}</span>
          <span class="badge">${formatTime(item.created_at)}</span>
          ${item.elapsed_s != null ? `<span class="badge">${escapeHtml(String(item.elapsed_s))}s</span>` : ""}
        </div>
        <p class="prompt-text">${escapeHtml(item.prompt || "")}</p>
        ${errorBlock}
        <div class="meta-actions">${actions.join("")}</div>
      </div>
    </article>
  `.trim();
  const card = wrap.firstElementChild;
  card.dataset.sig = itemSignature(item);
  return card;
}

function renderHistory(items) {
  historyCount.textContent = `${items.length} 条`;
  if (!items.length) {
    if (!historyList.querySelector(".empty")) {
      historyList.innerHTML = `<div class="empty">还没有生成记录。输入 prompt 后点「生成视频」。</div>`;
    }
    return;
  }

  const emptyEl = historyList.querySelector(".empty");
  if (emptyEl) emptyEl.remove();

  const existingById = new Map();
  for (const el of historyList.querySelectorAll(":scope > .history-item[data-id]")) {
    existingById.set(el.dataset.id, el);
  }

  const keepIds = new Set(items.map((it) => String(it.id)));
  for (const [id, el] of existingById.entries()) {
    if (!keepIds.has(id)) {
      el.remove();
      existingById.delete(id);
    }
  }

  let anchor = historyList.firstElementChild;
  for (const item of items) {
    const id = String(item.id);
    const sig = itemSignature(item);
    let node = existingById.get(id);
    if (!node) {
      node = buildHistoryCard(item);
      historyList.insertBefore(node, anchor);
    } else if (node.dataset.sig !== sig) {
      const replacement = buildHistoryCard(item);
      node.replaceWith(replacement);
      node = replacement;
    } else if (node !== anchor) {
      historyList.insertBefore(node, anchor);
    }
    anchor = node.nextElementSibling;
  }
}

async function refreshStatus() {
  const res = await fetch("/api/status", { cache: "no-store" });
  if (!res.ok) throw new Error("无法读取状态");
  const data = await res.json();

  const busy = !!data.busy;
  const current = data.current;

  if (busy) {
    const maxLen = window.matchMedia("(max-width: 560px)").matches ? 28 : 48;
    const promptPreview = current?.prompt
      ? current.prompt.slice(0, maxLen) + (current.prompt.length > maxLen ? "…" : "")
      : "生成中";
    setBusyUI(true, `正在生成：${promptPreview}`);
  } else if (lastBusy) {
    setBusyUI(false, "生成结束，可以继续");
  } else if (!statusText.classList.contains("error")) {
    setBusyUI(false, "空闲，可开始生成");
  }

  lastBusy = busy;
  renderHistory(data.history || []);

  if (busy && !pollTimer) {
    pollTimer = setInterval(() => {
      refreshStatus().catch(() => {});
    }, 1500);
  }
  if (!busy && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function onGenerate() {
  const prompt = promptEl.value.trim();
  if (!prompt) {
    setBusyUI(false, "请先输入 prompt", true);
    promptEl.focus();
    return;
  }
  if (generateBtn.disabled) return;

  setBusyUI(true, "任务已提交，开始渲染…");
  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        size: readComboValue(sizePresetEl, sizeCustomEl, "768x448"),
        frames: Number(readComboValue(framesPresetEl, framesCustomEl, "56")),
        seed: Number(readComboValue(seedPresetEl, seedCustomEl, "-1")),
        audio: audioEl.value,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "提交失败");
    }
    await refreshStatus();
  } catch (err) {
    setBusyUI(false, err.message || String(err), true);
    await refreshStatus().catch(() => {});
  }
}

async function onDelete(id) {
  const res = await fetch(`/api/history/${encodeURIComponent(id)}`, { method: "DELETE" });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    setBusyUI(false, data.error || "删除失败", true);
    return;
  }
  await refreshStatus();
}

generateBtn.addEventListener("click", onGenerate);

historyList.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-delete]");
  if (!btn) return;
  const id = btn.getAttribute("data-delete");
  if (!id) return;
  if (!confirm("删除这条历史记录和对应视频？")) return;
  onDelete(id).catch((err) => setBusyUI(false, err.message || String(err), true));
});

promptEl.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    onGenerate();
  }
});

refreshStatus().catch((err) => {
  setBusyUI(false, err.message || String(err), true);
});
