const $ = (id) => document.getElementById(id);

const promptEl = $("prompt");
const refInputEl = $("refInput");
const refPreviewEl = $("refPreview");
const refClearEl = $("refClear");
const sizePresetEl = $("sizePreset");
const sizeCustomEl = $("sizeCustom");
const framesPresetEl = $("framesPreset");
const framesCustomEl = $("framesCustom");
const seedPresetEl = $("seedPreset");
const seedCustomEl = $("seedCustom");
const audioEl = $("audio");
const generateBtn = $("generate");
const statusText = $("statusText");

const activePanel = $("activePanel");
const activeStageEl = $("activeStage");
const activePercentEl = $("activePercent");
const activeVideoProgressEl = $("activeVideoProgress");
const activeEtaEl = $("activeEta");
const activeElapsedEl = $("activeElapsed");
const activeBarEl = $("activeBar");
const activeMetaEl = $("activeMeta");
const activePromptEl = $("activePrompt");

const queueSection = $("queueSection");
const queueCountEl = $("queueCount");
const queueListEl = $("queueList");

const historyList = $("historyList");
const historyCount = $("historyCount");

let pollTimer = null;
let submitting = false;
let lastQueueSig = "";
let selectedRefs = [];

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(`读取图片失败: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function renderRefPreviews() {
  if (!selectedRefs.length) {
    refPreviewEl.classList.add("hidden");
    refClearEl.classList.add("hidden");
    refPreviewEl.innerHTML = "";
    return;
  }
  refPreviewEl.classList.remove("hidden");
  refClearEl.classList.remove("hidden");
  refPreviewEl.innerHTML = selectedRefs
    .map(
      (item, idx) => `
      <div class="ref-card">
        <img src="${escapeHtml(item.data_url)}" alt="${escapeHtml(item.name)}" />
        <button type="button" class="ref-card-del" data-remove-ref="${idx}" title="移除">×</button>
        <div class="ref-card-tag">&lt;Picture ${idx + 1}&gt;</div>
      </div>
    `
    )
    .join("");
}

refInputEl.addEventListener("change", async () => {
  const files = Array.from(refInputEl.files || []);
  refInputEl.value = "";
  if (!files.length) return;
  for (const file of files) {
    if (selectedRefs.length >= 4) {
      setStatusMessage("最多支持 4 张人脸参考图", { error: true });
      break;
    }
    if (file.size > 15 * 1024 * 1024) {
      setStatusMessage(`图片 ${file.name} 超过 15MB`, { error: true });
      continue;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      selectedRefs.push({ name: file.name, data_url: dataUrl });
    } catch (err) {
      setStatusMessage(err.message || String(err), { error: true });
    }
  }
  renderRefPreviews();
});

refPreviewEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-remove-ref]");
  if (!btn) return;
  const idx = Number(btn.getAttribute("data-remove-ref"));
  if (!Number.isNaN(idx)) {
    selectedRefs.splice(idx, 1);
    renderRefPreviews();
  }
});

refClearEl.addEventListener("click", () => {
  selectedRefs = [];
  renderRefPreviews();
});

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

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  if (s < 60) return `${s} 秒`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m} 分 ${String(rem).padStart(2, "0")} 秒`;
}

function setStatusMessage(message, { busy = false, error = false } = {}) {
  statusText.textContent = message;
  statusText.classList.toggle("busy", !!busy);
  statusText.classList.toggle("error", !!error);
}

function statusLabel(status) {
  if (status === "running") return "生成中";
  if (status === "queued") return "排队中";
  if (status === "done") return "完成";
  if (status === "error") return "失败";
  return status || "未知";
}

function renderActive(current) {
  if (!current) {
    activePanel.classList.add("hidden");
    return;
  }
  activePanel.classList.remove("hidden");
  const pct = Math.max(0, Math.min(100, Math.round(Number(current.progress) || 0)));
  const elapsed = Math.max(0, Number(current.elapsed_s) || 0);
  const totalFrames = Math.max(1, Number(current.frames) || 73);
  const totalVideoSec = totalFrames / 24;
  const generatedVideoSec = totalVideoSec * (pct / 100);

  activeStageEl.textContent = current.stage || "渲染中";
  activePercentEl.textContent = `${pct}%`;
  activeVideoProgressEl.textContent = `已生成视频 ${generatedVideoSec.toFixed(1)} / ${totalVideoSec.toFixed(1)} 秒`;

  if (pct >= 5 && pct < 100 && elapsed > 0) {
    const etaSec = (elapsed * (100 - pct)) / pct;
    activeEtaEl.textContent = `预计剩余约 ${formatDuration(etaSec)}`;
  } else if (pct >= 100) {
    activeEtaEl.textContent = "即将完成";
  } else {
    activeEtaEl.textContent = "预计剩余 计算中…";
  }

  activeElapsedEl.textContent = `已用时 ${formatDuration(elapsed)}`;
  activeBarEl.style.width = `${Math.max(2, pct)}%`;
  activeMetaEl.innerHTML = `
    <span class="badge">${escapeHtml(current.size || "-")}</span>
    <span class="badge">${escapeHtml(String(current.frames ?? "-"))} 帧</span>
    <span class="badge">seed ${escapeHtml(String(current.seed ?? "-"))}</span>
    <span class="badge">${current.audio === "generate" ? "含环境音" : "无声"}</span>
    ${current.ref_count ? `<span class="badge">人脸参考 ${current.ref_count} 张</span>` : ""}
  `;
  activePromptEl.textContent = current.prompt || "";
}

function renderQueue(queue) {
  const items = queue || [];
  queueCountEl.textContent = `${items.length} 个等待`;
  if (!items.length) {
    queueSection.classList.add("hidden");
    lastQueueSig = "";
    queueListEl.innerHTML = "";
    return;
  }
  queueSection.classList.remove("hidden");
  const sig = JSON.stringify(items.map((it) => [it.id, it.size, it.frames, it.seed, it.audio, it.prompt]));
  if (sig === lastQueueSig) return;
  lastQueueSig = sig;

  queueListEl.innerHTML = items
    .map(
      (item, idx) => `
      <article class="queue-item" data-queue-id="${escapeHtml(item.id)}">
        <div class="queue-main">
          <div class="meta-top">
            <span class="badge queued">队列 #${idx + 1}</span>
            <span class="badge">${escapeHtml(item.size || "-")}</span>
            <span class="badge">${escapeHtml(String(item.frames ?? "-"))} 帧</span>
            <span class="badge">seed ${escapeHtml(String(item.seed ?? "-"))}</span>
            <span class="badge">${item.audio === "generate" ? "含环境音" : "无声"}</span>
            ${item.ref_count ? `<span class="badge">人脸参考 ${item.ref_count} 张</span>` : ""}
          </div>
          <p class="prompt-text">${escapeHtml(item.prompt || "")}</p>
        </div>
        <button type="button" class="queue-remove" data-remove-queue="${escapeHtml(item.id)}">删除</button>
      </article>
    `
    )
    .join("");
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
      historyList.innerHTML = `<div class="empty">还没有生成记录。输入 prompt 后点「加入队列生成」。</div>`;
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
  const current = data.current || null;
  const queue = data.queue || [];

  generateBtn.textContent = busy ? "加入队列" : "开始生成";
  generateBtn.disabled = submitting;

  renderActive(current);
  renderQueue(queue);
  renderHistory(data.history || []);

  if (busy) {
    const qNote = queue.length ? `，队列还有 ${queue.length} 个等待` : "，可继续输入下一条加入队列";
    const pct = Math.round(Number(current?.progress) || 0);
    setStatusMessage(`正在生成（${pct}% · ${Math.floor(Number(current?.elapsed_s) || 0)}s）${qNote}`, { busy: true });
  } else if (!statusText.classList.contains("error")) {
    setStatusMessage("空闲，输入提示词即可开始生成");
  }

  const shouldPoll = busy || queue.length > 0;
  if (shouldPoll && !pollTimer) {
    pollTimer = setInterval(() => {
      refreshStatus().catch(() => {});
    }, 1000);
  }
  if (!shouldPoll && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function onGenerate() {
  const prompt = promptEl.value.trim();
  if (!prompt) {
    setStatusMessage("请先输入 prompt", { error: true });
    promptEl.focus();
    return;
  }
  if (submitting) return;

  submitting = true;
  generateBtn.disabled = true;
  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        size: readComboValue(sizePresetEl, sizeCustomEl, "1080x1920"),
        frames: Number(readComboValue(framesPresetEl, framesCustomEl, "141")),
        seed: Number(readComboValue(seedPresetEl, seedCustomEl, "-1")),
        audio: audioEl.value,
        refs: selectedRefs.map((r) => ({ name: r.name, data_url: r.data_url })),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "提交失败");
    }
    promptEl.value = "";
    setStatusMessage(`已加入队列（当前排第 ${data.queue_position} 位）`, { busy: true });
    await refreshStatus();
  } catch (err) {
    setStatusMessage(err.message || String(err), { error: true });
    await refreshStatus().catch(() => {});
  } finally {
    submitting = false;
    generateBtn.disabled = false;
  }
}

async function onRemoveQueue(id) {
  const res = await fetch(`/api/queue/${encodeURIComponent(id)}`, { method: "DELETE" });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    setStatusMessage(data.error || "删除队列任务失败", { error: true });
    return;
  }
  await refreshStatus();
}

async function onDeleteHistory(id) {
  const res = await fetch(`/api/history/${encodeURIComponent(id)}`, { method: "DELETE" });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    setStatusMessage(data.error || "删除失败", { error: true });
    return;
  }
  await refreshStatus();
}

generateBtn.addEventListener("click", onGenerate);

queueListEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-remove-queue]");
  if (!btn) return;
  const id = btn.getAttribute("data-remove-queue");
  if (!id) return;
  onRemoveQueue(id).catch((err) => setStatusMessage(err.message || String(err), { error: true }));
});

historyList.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-delete]");
  if (!btn) return;
  const id = btn.getAttribute("data-delete");
  if (!id) return;
  if (!confirm("删除这条历史记录和对应视频？")) return;
  onDeleteHistory(id).catch((err) => setStatusMessage(err.message || String(err), { error: true }));
});

promptEl.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    onGenerate();
  }
});

refreshStatus().catch((err) => {
  setStatusMessage(err.message || String(err), { error: true });
});
