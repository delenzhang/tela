const $ = (id) => document.getElementById(id);

const promptEl = $("prompt");
const promptTemplateEl = $("promptTemplate");
const promptReloadEl = $("promptReload");
const promptConfigHint = $("promptConfigHint");
const promptStyleEl = $("promptStyle");
const promptCameraEl = $("promptCamera");
const promptSceneEl = $("promptScene");
const sizePresetEl = $("sizePreset");
const sizeCustomEl = $("sizeCustom");
const framesPresetEl = $("framesPreset");
const framesCustomEl = $("framesCustom");
const seedPresetEl = $("seedPreset");
const seedCustomEl = $("seedCustom");
const audioEl = $("audio");
const qualityEl = $("quality");
const promptNegEl = $("promptNeg");
const promptNegHint = $("promptNegHint");
const renderModeEl = $("renderMode");
const renderModeHint = $("renderModeHint");
const faceLockEl = $("faceLock");
const faceLockHint = $("faceLockHint");
const faceModeEl = $("faceMode");
const faceModeHint = $("faceModeHint");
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
const activeNegEl = $("activeNeg");

const queueSection = $("queueSection");
const queueCountEl = $("queueCount");
const queueListEl = $("queueList");

const historyTabsEl = $("historyTabs");
const historyList = $("historyList");
const historyCount = $("historyCount");

let pollTimer = null;
let submitting = false;
let lastQueueSig = "";
let lastHistoryItems = [];
let activeHistoryWeek = "";
let lastHistoryTabsSig = "";
const MAX_REFS = 4;
const REF_KINDS = { face: { label: "人脸", tag: "Face" }, body: { label: "身材", tag: "Body" } };
const refGroups = Object.fromEntries(
  Array.from(document.querySelectorAll("[data-ref-kind]"), (root) => [
    root.dataset.refKind,
    {
      items: [],
      input: root.querySelector("[data-ref-input]"),
      preview: root.querySelector("[data-ref-preview]"),
      clear: root.querySelector("[data-ref-clear]"),
    },
  ])
);
let promptTemplates = new Map();
let activeTemplate = "";

function parseNamedOption(raw) {
  const idx = raw.indexOf("|");
  if (idx === -1) return { label: raw.slice(0, 24), text: raw };
  return { label: raw.slice(0, idx).trim(), text: raw.slice(idx + 1).trim() };
}

function syncOptions(select, items, randomLabel, preferred) {
  select.innerHTML =
    `<option value="">${randomLabel}</option>` +
    items.map(({ key, label }) => `<option value="${escapeHtml(key)}">${escapeHtml(label)}</option>`).join("");
  select.value = items.some((item) => item.key === preferred) ? preferred : "";
  select.classList.toggle("hidden", !items.length);
}

function syncFaceOptions(tpl) {
  const list = tpl?.faces || [];
  const keep = faceModeEl.value;
  if (!tpl) {
    faceModeEl.innerHTML = `<option value="manual">沿用手动提示词</option>`;
    faceModeEl.value = "manual";
    syncFaceModeHint();
    return;
  }
  faceModeEl.innerHTML =
    `<option value="">随机不同国家顶级模特（不重复）</option>` +
    list.map(({ label }) => `<option value="pick:${escapeHtml(label)}">指定 · ${escapeHtml(label)}</option>`).join("");
  if (list.some((f) => `pick:${f.label}` === keep)) {
    faceModeEl.value = keep;
  } else if (faceLockEl.value === "fixed" && list.length) {
    faceModeEl.value = `pick:${list[0].label}`;
  } else {
    faceModeEl.value = "";
  }
  syncFaceModeHint();
}

const TEMPLATE_LABELS = {
  supermodel: "T台走秀",
  supermodel_makeup: "后台化妆",
  supermodel_selfie: "超模自拍",
  supermodel_offstage: "场下场面",
  supermodel_vlog: "超模口播Vlog",
  supermodel_studio: "影棚硬照反差",
  supermodel_paparazzi: "狗仔街拍围堵",
  supermodel_pool: "豪华泳池游泳",
  supermodel_cn_llm: "中国超模碳基小模型",
};
const AUDIO_TEMPLATES = new Set(["supermodel_vlog", "supermodel_studio", "supermodel_paparazzi", "supermodel_pool", "supermodel_cn_llm"]);
let audioTouched = false;
audioEl?.addEventListener("change", () => {
  audioTouched = true;
});

// Scene syntax: 名称 [镜头名, 镜头名] | English text. Without brackets all cameras apply.
function prepareTemplate(tpl) {
  const { vars, styles } = tpl;
  const cameras = (vars[""]?.camera || []).map(parseNamedOption).map((c) => ({ ...c, key: c.label }));
  const faces = (vars[""]?.face || []).map(parseNamedOption);
  const scenes = [];
  for (const style of [...styles, { key: "", label: "" }]) {
    for (const raw of vars[style.key]?.scene || []) {
      const named = parseNamedOption(raw);
      const restriction = named.label.match(/\s*\[([^\]]+)\]$/);
      const name = restriction ? named.label.slice(0, restriction.index) : named.label;
      const allowed = restriction?.[1].split(/[,，]/).map((s) => s.trim());
      if (allowed?.some((key) => !cameras.some((c) => c.key === key))) {
        throw new Error(`${tpl.name} 的「${name}」引用了不存在的镜头，请检查 # camera`);
      }
      scenes.push({
        key: `${style.key}:${raw.includes("|") ? name : raw}`,
        style: style.key,
        label: styles.length > 1 && style.label ? `${style.label} · ${name}` : name,
        text: named.text,
        cameras: allowed ? cameras.filter((c) => allowed.includes(c.key)) : cameras,
      });
    }
  }
  return { ...tpl, cameras, faces, scenes };
}

function linkedOptions(tpl, style, sceneKey, cameraKey) {
  const byStyle = (tpl?.scenes || []).filter((s) => !style || !s.style || s.style === style);
  const scene = byStyle.find((s) => s.key === sceneKey);
  const cameras = scene ? scene.cameras : (tpl?.cameras || []).filter(
    (c) => !byStyle.length || byStyle.some((s) => s.cameras.includes(c))
  );
  const camera = cameras.find((c) => c.key === cameraKey);
  const scenes = camera ? byStyle.filter((s) => s.cameras.includes(camera)) : byStyle;
  return { scenes, scene, cameras, camera };
}

function syncLinkedOptions() {
  const tpl = promptTemplates.get(promptTemplateEl.value);
  const { scenes, cameras } = linkedOptions(tpl, promptStyleEl.value, promptSceneEl.value, promptCameraEl.value);
  syncOptions(promptSceneEl, scenes, "随机场景", promptSceneEl.value);
  syncOptions(promptCameraEl, cameras, "随机镜头", promptCameraEl.value);
}

promptStyleEl.addEventListener("change", () => {
  promptSceneEl.value = "";
  syncLinkedOptions();
});
promptSceneEl.addEventListener("change", () => {
  const tpl = promptTemplates.get(promptTemplateEl.value);
  const scene = tpl?.scenes.find((s) => s.key === promptSceneEl.value);
  if (scene?.style) promptStyleEl.value = scene.style;
  syncLinkedOptions();
});
promptCameraEl.addEventListener("change", syncLinkedOptions);

function applyPromptTemplate(name) {
  const tpl = promptTemplates.get(name);
  const changed = name !== activeTemplate;
  const previous = promptTemplates.get(activeTemplate);
  activeTemplate = name;
  if (changed) {
    promptSceneEl.value = "";
    promptCameraEl.value = "";
  }
  syncOptions(promptStyleEl, tpl?.styles || [], "随机风格", changed ? tpl?.default_style : promptStyleEl.value);
  syncLinkedOptions();
  syncFaceOptions(tpl);
  if (changed && !audioTouched && audioEl) {
    if (AUDIO_TEMPLATES.has(name)) audioEl.value = "generate";
    else if (tpl) audioEl.value = "none";
  }
  if (!tpl) {
    if (promptEl.value === previous?.prompt) promptEl.value = "";
    if (promptNegEl.value === previous?.prompt_neg) promptNegEl.value = "";
    return;
  }
  promptEl.value = tpl.prompt;
  promptNegEl.value = tpl.prompt_neg || "";
}

const shuffleBags = new Map();

// Shuffle-bag picker: cycles through all options without consecutive repeats.
function pickNoRepeat(bagKey, list) {
  if (!list.length) return undefined;
  if (list.length === 1) return list[0];
  let bag = shuffleBags.get(bagKey);
  if (!bag || bag.size !== list.length || !bag.queue.length) {
    const indices = list.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    if (bag && bag.last !== undefined && indices[0] === bag.last) {
      const swap = 1 + Math.floor(Math.random() * (indices.length - 1));
      [indices[0], indices[swap]] = [indices[swap], indices[0]];
    }
    bag = { size: list.length, queue: indices, last: bag?.last };
    shuffleBags.set(bagKey, bag);
  }
  const idx = bag.queue.shift();
  bag.last = idx;
  return list[idx];
}

const FALLBACK_FACES = [
  "柔美鹅蛋脸 | a soft oval face shape, gentle rounded jawline, bright almond eyes, and straight honey-blonde hair",
  "精致心形脸 | a delicate heart-shaped face, tapered chin, vivid green eyes, and loose chestnut waves",
  "立体菱形脸 | a sculpted diamond face shape, prominent high cheekbones, sharp brows, and sleek platinum-blonde hair",
  "方下颌超模脸 | a defined square-jawed editorial face, strong cheekbones, deep-set hazel eyes, and voluminous ash-blonde hair",
  "微圆鹅蛋脸 | a youthful softly rounded oval face, soft full cheeks, wide expressive eyes, and warm golden-brown hair",
].map(parseNamedOption);

function syncFaceModeHint() {
  const hasFaceRef = refGroups.face.items.length > 0;
  const tpl = promptTemplates.get(promptTemplateEl.value);
  const list = tpl?.faces || [];
  if (hasFaceRef) {
    faceLockEl.value = "fixed";
    faceLockEl.disabled = true;
    faceModeEl.disabled = true;
    faceLockHint.textContent = "已上传人脸参考图，自动锁定为固定人脸。";
    faceModeHint.textContent = "使用上传的人脸，暂停模板脸型选择；清空人脸图后恢复。";
    return;
  }
  faceLockEl.disabled = false;
  const fixed = faceLockEl.value === "fixed";
  if (!tpl) {
    faceModeEl.disabled = true;
    faceLockHint.textContent = fixed ? "固定沿用手动提示词，不额外随机附加脸型。" : "每次提交自动随机附加不同脸型描述。";
    faceModeHint.textContent = "手动输入模式无需选择模板国家美女。";
    return;
  }
  if (fixed) {
    faceModeEl.disabled = false;
    if (!faceModeEl.value && list.length) faceModeEl.value = `pick:${list[0].label}`;
    faceLockHint.textContent = "每次任务使用同一位国家美女描述（严格锁同脸可再传 1 张人脸图）。";
    faceModeHint.textContent = "可自由切换要固定的国家美女风格。";
  } else {
    faceModeEl.value = "";
    faceModeEl.disabled = true;
    faceLockHint.textContent = "每次加入队列自动切换不同国家顶级模特，连续不重复。";
    faceModeHint.textContent = "如需指定固定某国美女，请先将左侧「人脸是否固定」改为「固定人脸」。";
  }
}

faceLockEl.addEventListener("change", syncFaceModeHint);
faceModeEl.addEventListener("change", () => {
  if (faceModeEl.value.startsWith("pick:")) faceLockEl.value = "fixed";
  else if (faceModeEl.value === "") faceLockEl.value = "random";
  syncFaceModeHint();
});

// Resolve style → scene → camera before substitution, regardless of placeholder order.
function expandTemplateVars(prompt, neg) {
  const tpl = promptTemplates.get(promptTemplateEl.value);
  const vars = tpl?.vars || {};
  const styles = tpl?.styles || [];
  let style = promptStyleEl.value;
  const linked = linkedOptions(tpl, style, promptSceneEl.value, promptCameraEl.value);
  if ((promptSceneEl.value && !linked.scene) || (promptCameraEl.value && !linked.camera)) {
    throw new Error("场景与镜头不匹配，请重新选择。");
  }
  const slots = new Set(Array.from(`${prompt}\n${neg}`.matchAll(/\{(\w+)\}/g), (m) => m[1]));
  const draw = (name, list) => {
    const pool = list.map((item) => item.key ?? item);
    return pickNoRepeat(JSON.stringify([tpl?.name, name, pool]), list);
  };
  if (linked.scene?.style) style = linked.scene.style;
  if (!style && styles.length) {
    const eligible = styles.filter(({ key }) => {
      if (slots.has("scene") && !linked.scenes.some((s) => !s.style || s.style === key)) return false;
      return !slots.has("outfit") || vars[key]?.outfit?.length || vars[""]?.outfit?.length;
    });
    style = draw("style", eligible)?.key || "";
  }
  const scenePool = linked.scenes.filter((s) => !s.style || s.style === style);
  const scene = slots.has("scene") ? linked.scene || draw("scene", scenePool) : null;
  const camera = slots.has("camera") ? linked.camera || draw("camera", scene?.cameras || linked.cameras) : null;
  const fixedFace = faceLockEl.value === "fixed";
  const faceMode = faceModeEl.value;
  const hasFaceRef = refGroups.face.items.length > 0;
  const picks = new Map();
  let faceLabel = "";
  for (const name of slots) {
    if (name === "camera") {
      if (camera) picks.set(name, camera.text);
    } else if (name === "scene") {
      if (scene) picks.set(name, scene.text);
    } else if (name === "face") {
      if (hasFaceRef) {
        picks.set(name, "");
        faceLabel = "人脸参考图";
        continue;
      }
      const pool = tpl?.faces.length ? tpl.faces : FALLBACK_FACES;
      const chosen = !fixedFace
        ? pickNoRepeat("face", pool)
        : pool.find((f) => `pick:${f.label}` === faceMode) || pool[0];
      faceLabel = chosen.label;
      picks.set(name, chosen.text);
    } else {
      const options = vars[style]?.[name] || vars[""]?.[name];
      if (options?.length) picks.set(name, parseNamedOption(draw(`${style}:${name}`, options)).text);
    }
  }
  const fill = (text) => text.replace(/\{(\w+)\}/g, (whole, name) => picks.get(name) ?? whole);
  let filledPrompt = fill(prompt);
  if (!tpl && !hasFaceRef && !fixedFace && !slots.has("face")) {
    const extra = pickNoRepeat("face:fallback", FALLBACK_FACES);
    faceLabel = extra.label;
    filledPrompt += `\n\nDistinct model appearance for this take: ${extra.text}.`;
  }
  const label = styles.find((s) => s.key === style)?.label || (style ? style : "");
  return {
    prompt: filledPrompt,
    neg: fill(neg),
    label,
    cameraLabel: camera?.label,
    sceneLabel: scene?.label,
    faceLabel,
    outfitHint: picks.get("outfit")?.split(" / ")[0].slice(0, 36),
    used: picks.size > 0,
  };
}

async function loadPromptTemplates({ apply = true } = {}) {
  const res = await fetch("/api/prompts", { cache: "no-store" });
  if (!res.ok) throw new Error("无法读取提示词模板");
  const data = await res.json();
  const list = [];
  const errors = [];
  for (const tpl of data.prompts || []) {
    try {
      list.push(prepareTemplate(tpl));
    } catch (error) {
      errors.push(error.message);
    }
  }
  promptConfigHint.textContent = errors.length ? `已跳过配置有误的模板：${errors.join("；")}` : "";
  promptConfigHint.classList.toggle("hidden", !errors.length);
  promptTemplates = new Map(list.map((p) => [p.name, p]));
  const keep = promptTemplateEl.value;
  promptTemplateEl.innerHTML =
    `<option value="">（手动输入）</option>` +
    list.map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(TEMPLATE_LABELS[p.name] || p.name)}</option>`).join("");
  const pick = promptTemplates.has(keep) ? keep : promptTemplates.has(data.default) ? data.default : list[0]?.name || "";
  promptTemplateEl.value = pick;
  if (apply) applyPromptTemplate(pick);
  return list.length;
}

promptTemplateEl.addEventListener("change", () => applyPromptTemplate(promptTemplateEl.value));
promptReloadEl.addEventListener("click", () => {
  loadPromptTemplates()
    .then((n) => setStatusMessage(n ? `已从 comfyui/prompt/ 重新加载 ${n} 个模板` : "comfyui/prompt/ 下没有可用的 .md 模板"))
    .catch((err) => setStatusMessage(err.message || String(err), { error: true }));
});

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(`读取图片失败: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function totalRefs() {
  return Object.values(refGroups).reduce((n, g) => n + g.items.length, 0);
}

function renderRefPreviews(kind) {
  const group = refGroups[kind];
  const has = group.items.length > 0;
  group.preview.classList.toggle("hidden", !has);
  group.clear.classList.toggle("hidden", !has);
  group.preview.innerHTML = group.items
    .map(
      (item, idx) => `
      <div class="ref-card">
        <img src="${escapeHtml(item.data_url)}" alt="${escapeHtml(item.name)}" />
        <button type="button" class="ref-card-del" data-remove-ref="${idx}" title="移除">×</button>
        <div class="ref-card-tag">&lt;${REF_KINDS[kind].tag} ${idx + 1}&gt;</div>
      </div>
    `
    )
    .join("");
  if (kind === "face") syncFaceModeHint();
}

for (const [kind, group] of Object.entries(refGroups)) {
  group.input.addEventListener("change", async () => {
    const files = Array.from(group.input.files || []);
    group.input.value = "";
    for (const file of files) {
      if (totalRefs() >= MAX_REFS) {
        setStatusMessage(`人脸 + 身材参考图合计最多 ${MAX_REFS} 张`, { error: true });
        break;
      }
      if (file.size > 15 * 1024 * 1024) {
        setStatusMessage(`图片 ${file.name} 超过 15MB`, { error: true });
        continue;
      }
      try {
        group.items.push({ name: file.name, data_url: await readFileAsDataUrl(file) });
      } catch (err) {
        setStatusMessage(err.message || String(err), { error: true });
      }
    }
    renderRefPreviews(kind);
  });

  group.preview.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-ref]");
    if (!btn) return;
    group.items.splice(Number(btn.getAttribute("data-remove-ref")), 1);
    renderRefPreviews(kind);
  });

  group.clear.addEventListener("click", () => {
    group.items = [];
    renderRefPreviews(kind);
  });
}

function refBadgesHtml(item) {
  const face = item.face_count ?? item.ref_count ?? 0;
  const body = item.body_count ?? 0;
  return [
    face ? `<span class="badge">人脸参考 ${face} 张</span>` : "",
    body ? `<span class="badge">身材参考 ${body} 张</span>` : "",
  ].join("");
}

function refPayload(kind) {
  return refGroups[kind].items.map((r) => ({ name: r.name, data_url: r.data_url }));
}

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

let windowPlan = {
  load_limit: 40000000,
  pixel_limit: 1500000,
  long_frames: 141,
  window_frames: 90,
  window_overlap: 22,
};
let renderModeTouched = false;

function sizePixels(size) {
  const wh = String(size).match(/^(\d+)[xX](\d+)$/);
  if (wh) {
    const up = (v) => Math.ceil(Number(v) / 32) * 32;
    return up(wh[1]) * up(wh[2]);
  }
  const mp = String(size).match(/^(\d+(?:\.\d+)?)[mM][pP]$/);
  return mp ? Math.round(Number(mp[1]) * 1e6) : 0;
}

function planRender(size, frames, mode) {
  const latentFrames = Math.floor((frames - 1) / 4) + 1;
  let forced = null;
  if (frames > windowPlan.long_frames) forced = "long";
  else if (
    sizePixels(size) > windowPlan.pixel_limit ||
    sizePixels(size) * latentFrames > windowPlan.load_limit
  )
    forced = "vram";
  const windowed = forced !== null || (mode === "window" && frames > windowPlan.window_frames);
  let windows = 0;
  if (windowed && frames > windowPlan.window_frames) {
    const step = windowPlan.window_frames - windowPlan.window_overlap;
    windows = 1 + Math.ceil((frames - windowPlan.window_frames) / step);
  }
  return { windowed, forced, windows, canWindow: forced !== null || frames > windowPlan.window_frames };
}

function syncRenderPlan() {
  const size = readComboValue(sizePresetEl, sizeCustomEl, "1080x1920");
  const frames = Number(readComboValue(framesPresetEl, framesCustomEl, "141")) || 0;
  const singleOpt = renderModeEl.querySelector('option[value="single"]');
  const windowOpt = renderModeEl.querySelector('option[value="window"]');
  const probe = planRender(size, frames, "single");

  singleOpt.disabled = probe.forced !== null;
  windowOpt.disabled = !probe.canWindow;
  if (singleOpt.disabled) renderModeEl.value = "window";
  else if (windowOpt.disabled || !renderModeTouched) renderModeEl.value = "single";
  renderModeEl.disabled = singleOpt.disabled || windowOpt.disabled;

  const plan = planRender(size, frames, renderModeEl.value);
  const segText = plan.windows ? `约 ${plan.windows} 段（每段 ${windowPlan.window_frames} 帧）` : "引擎自动分段";
  if (probe.forced === "vram") {
    renderModeHint.textContent = `${size} 超出 8GB 单次渲染能力，只能分片：${segText}`;
  } else if (probe.forced === "long") {
    renderModeHint.textContent = `超过约 6 秒只能分片：${segText}`;
  } else if (plan.windowed) {
    renderModeHint.textContent = `分片：${segText}。可用 || 分隔每段 prompt`;
  } else if (!probe.canWindow) {
    renderModeHint.textContent = `≤${windowPlan.window_frames} 帧无需分片`;
  } else {
    renderModeHint.textContent = "一次生成整段，画面连贯性最好";
  }
  renderModeHint.classList.toggle("warn", probe.forced !== null);

  const fast = qualityEl.value !== "standard";
  const negOff = fast || plan.windowed;
  promptNegEl.disabled = negOff;
  promptNegEl.closest(".neg-field")?.classList.toggle("is-disabled", negOff);
  if (fast) {
    promptNegHint.textContent =
      "快速模式（LCM 蒸馏）固定 CFG=1.0，负向描述不生效，强行提高 CFG 会过饱和、过锐、皮肤塑料感。需要负向请选「质量优先」。";
  } else if (plan.windowed) {
    promptNegHint.textContent =
      "分片渲染不支持负向描述（引擎要求 CFG=1.0）。请把不想出现的内容写进正向 Prompt，如 no watermark, head and feet in frame。";
  } else {
    promptNegHint.textContent = "质量优先 + 单次渲染时生效，会自动把 CFG 提到 1.5（耗时略增）。";
  }
  promptNegHint.classList.toggle("warn", negOff);
}

renderModeEl.addEventListener("change", () => {
  renderModeTouched = true;
  syncRenderPlan();
});
for (const el of [sizePresetEl, framesPresetEl, qualityEl]) el.addEventListener("change", syncRenderPlan);
for (const el of [sizeCustomEl, framesCustomEl]) el.addEventListener("input", syncRenderPlan);
syncRenderPlan();
syncFaceModeHint();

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
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h} 时 ${String(m).padStart(2, "0")} 分 ${String(rem).padStart(2, "0")} 秒`;
  if (m > 0) return `${m} 分 ${String(rem).padStart(2, "0")} 秒`;
  return `${rem} 秒`;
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

function qualityBadgeHtml(item) {
  const quality =
    item.quality === "standard"
      ? `<span class="badge">质量 25 步</span>`
      : `<span class="badge">快速 LCM</span>`;
  if (item.render_mode !== "window") return quality;
  const seg = item.windows ? ` ${item.windows} 段` : "";
  return `${quality}<span class="badge">分片${seg}</span>`;
}

function copyWrapHtml(innerHtml, text) {
  return `<div class="copy-wrap">${innerHtml}<button type="button" class="copy-btn" data-copy="${escapeHtml(text)}" title="复制">复制</button></div>`;
}

function promptBlockHtml(item) {
  const prompt = String(item.prompt || "");
  return copyWrapHtml(`<p class="prompt-text">${escapeHtml(prompt)}</p>`, prompt);
}

function negBlockHtml(item) {
  const neg = String(item.prompt_neg || "").trim();
  if (!neg) return "";
  const skipped = { skipped_window: "分片渲染", skipped_fast: "快速模式" }[item.neg_status];
  const note = skipped ? `<span class="neg-note">（${skipped}，本次未生效）</span>` : "";
  return copyWrapHtml(
    `<p class="prompt-neg-text"><span class="neg-label">负向：</span>${escapeHtml(neg)}${note}</p>`,
    neg
  );
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // LAN http:// origins have no Clipboard API.
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  if (!ok) throw new Error("复制失败");
}

document.addEventListener("click", (event) => {
  const btn = event.target.closest(".copy-btn");
  if (!btn) return;
  copyText(btn.dataset.copy || "")
    .then(() => {
      btn.textContent = "已复制";
      btn.classList.add("copied");
    })
    .catch(() => {
      btn.textContent = "失败";
    })
    .finally(() => {
      clearTimeout(btn._resetTimer);
      btn._resetTimer = setTimeout(() => {
        btn.textContent = "复制";
        btn.classList.remove("copied");
      }, 1200);
    });
});

function setHtmlIfChanged(el, html) {
  if (el.dataset.html === html) return;
  el.dataset.html = html;
  el.innerHTML = html;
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
    ${refBadgesHtml(current)}
    ${qualityBadgeHtml(current)}
  `;
  setHtmlIfChanged(activePromptEl, promptBlockHtml(current));
  setHtmlIfChanged(activeNegEl, negBlockHtml(current));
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
  const sig = JSON.stringify(
    items.map((it) => [
      it.id, it.size, it.frames, it.seed, it.audio, it.prompt, it.prompt_neg, it.quality, it.render_mode,
    ])
  );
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
            ${refBadgesHtml(item)}
            ${qualityBadgeHtml(item)}
          </div>
          ${promptBlockHtml(item)}
          ${negBlockHtml(item)}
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
    item.quality || "fast",
    item.prompt_neg || "",
    item.neg_status || "",
    item.render_mode || "",
  ]);
}

function parseSizeAspect(size) {
  const m = String(size || "").match(/^(\d+)x(\d+)$/i);
  if (!m) return null;
  const w = Number(m[1]);
  const h = Number(m[2]);
  if (h > w) return "portrait";
  if (w > h) return "landscape";
  return "square";
}

function applyMediaLayout(card) {
  if (!card) return;
  const video = card.querySelector("video");
  let kind = null;
  if (video && video.videoWidth && video.videoHeight) {
    const w = video.videoWidth;
    const h = video.videoHeight;
    kind = h > w ? "portrait" : w > h ? "landscape" : "square";
  } else {
    kind = parseSizeAspect(card.dataset.size);
  }
  card.classList.remove("is-portrait", "is-landscape", "is-square");
  if (kind === "portrait") card.classList.add("is-portrait");
  else if (kind === "landscape") card.classList.add("is-landscape");
  else if (kind === "square") card.classList.add("is-square");
}

function buildHistoryCard(item) {
  const inner =
    item.status === "done" && item.video_url
      ? `<video controls playsinline preload="metadata" src="${escapeHtml(item.video_url)}"></video>`
      : `<div class="placeholder">${item.status === "running" ? "渲染中…" : "暂无预览"}</div>`;
  const media = `<div class="media-frame">${inner}</div>`;
  const qualityBadge = qualityBadgeHtml(item);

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
    <article class="history-item" data-id="${escapeHtml(item.id)}" data-size="${escapeHtml(item.size || "")}">
      ${media}
      <div class="meta">
        <div class="meta-top">
          <span class="badge ${escapeHtml(item.status || "")}">${statusLabel(item.status)}</span>
          ${qualityBadge}
          <span class="badge">${escapeHtml(item.size || "-")}</span>
          <span class="badge">${escapeHtml(String(item.frames ?? "-"))} 帧</span>
          <span class="badge">seed ${escapeHtml(String(item.seed ?? "-"))}</span>
          <span class="badge">${formatTime(item.created_at)}</span>
          ${item.elapsed_s != null ? `<span class="badge">${formatDuration(item.elapsed_s)}</span>` : ""}
        </div>
        ${promptBlockHtml(item)}
        ${negBlockHtml(item)}
        ${errorBlock}
        <div class="meta-actions">${actions.join("")}</div>
      </div>
    </article>
  `.trim();
  const card = wrap.firstElementChild;
  card.dataset.sig = itemSignature(item);
  applyMediaLayout(card);
  return card;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function weekStartDate(date) {
  const diffToMon = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - diffToMon);
}

function weekKeyOf(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatWeekLabel(start, now = new Date()) {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const curStart = weekStartDate(now);
  const diffDays = Math.round((curStart - start) / 86400000);
  const sameYearAsNow = start.getFullYear() === now.getFullYear() && end.getFullYear() === now.getFullYear();
  const startText = sameYearAsNow
    ? `${pad2(start.getMonth() + 1)}/${pad2(start.getDate())}`
    : `${start.getFullYear()}/${pad2(start.getMonth() + 1)}/${pad2(start.getDate())}`;
  const endText =
    start.getFullYear() === end.getFullYear()
      ? `${pad2(end.getMonth() + 1)}/${pad2(end.getDate())}`
      : `${end.getFullYear()}/${pad2(end.getMonth() + 1)}/${pad2(end.getDate())}`;
  const range = `${startText}–${endText}`;
  if (diffDays === 0) return `本周 · ${range}`;
  if (diffDays === 7) return `上周 · ${range}`;
  return range;
}

function groupHistoryByWeek(items, now = new Date()) {
  const groups = new Map();
  for (const item of items) {
    const ts = Number(item?.created_at);
    let key = "unknown";
    let sortKey = -Infinity;
    let label = "未知时间";
    if (Number.isFinite(ts) && ts > 0) {
      const start = weekStartDate(new Date(ts * 1000));
      key = weekKeyOf(start);
      sortKey = start.getTime();
      label = formatWeekLabel(start, now);
    }
    let group = groups.get(key);
    if (!group) {
      group = { key, sortKey, label, items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  return Array.from(groups.values()).sort((a, b) => b.sortKey - a.sortKey);
}

function renderHistoryTabs(weeks) {
  if (!historyTabsEl) return;
  historyTabsEl.classList.toggle("hidden", !weeks.length);
  if (!weeks.length) {
    lastHistoryTabsSig = "";
    historyTabsEl.innerHTML = "";
    return;
  }
  const sig = JSON.stringify([activeHistoryWeek, weeks.map((w) => [w.key, w.label, w.items.length])]);
  if (sig === lastHistoryTabsSig) return;
  lastHistoryTabsSig = sig;
  historyTabsEl.innerHTML = weeks
    .map((w) => {
      const active = w.key === activeHistoryWeek;
      return `<button type="button" class="history-tab${active ? " active" : ""}" role="tab" aria-selected="${active ? "true" : "false"}" data-week="${escapeHtml(w.key)}">${escapeHtml(w.label)} <span class="history-tab-count">${w.items.length}</span></button>`;
    })
    .join("");
}

function renderHistoryCards(items) {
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

function renderHistory(items) {
  lastHistoryItems = items || [];
  if (!lastHistoryItems.length) {
    activeHistoryWeek = "";
    renderHistoryTabs([]);
    historyCount.textContent = "0 条";
    renderHistoryCards([]);
    return;
  }

  const weeks = groupHistoryByWeek(lastHistoryItems);
  if (!weeks.some((w) => w.key === activeHistoryWeek)) {
    activeHistoryWeek = weeks[0].key;
  }
  const activeGroup = weeks.find((w) => w.key === activeHistoryWeek) || weeks[0];
  renderHistoryTabs(weeks);
  historyCount.textContent =
    weeks.length > 1
      ? `当周 ${activeGroup.items.length} 条 · 共 ${lastHistoryItems.length} 条`
      : `${lastHistoryItems.length} 条`;
  renderHistoryCards(activeGroup.items);
}

async function refreshStatus() {
  const res = await fetch("/api/status", { cache: "no-store" });
  if (!res.ok) throw new Error("无法读取状态");
  const data = await res.json();

  if (data.window_plan && JSON.stringify(data.window_plan) !== JSON.stringify(windowPlan)) {
    windowPlan = data.window_plan;
    syncRenderPlan();
  }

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
    setStatusMessage(`正在生成（${pct}% · ${formatDuration(current?.elapsed_s)}）${qNote}`, { busy: true });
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
    const expanded = expandTemplateVars(prompt, promptNegEl.disabled ? "" : promptNegEl.value.trim());
    const unresolved = `${expanded.prompt}\n${expanded.neg}`.match(/\{\w+\}/);
    if (unresolved) {
      throw new Error(`提示词里的 ${unresolved[0]} 没有可用的随机选项：请点「重新加载」模板，或检查模板里对应的 # 段落`);
    }
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: expanded.prompt,
        size: readComboValue(sizePresetEl, sizeCustomEl, "1080x1920"),
        frames: Number(readComboValue(framesPresetEl, framesCustomEl, "141")),
        seed: Number(readComboValue(seedPresetEl, seedCustomEl, "-1")),
        audio: audioEl.value,
        face_refs: refPayload("face"),
        body_refs: refPayload("body"),
        quality: qualityEl.value,
        render_mode: renderModeEl.value,
        prompt_neg: expanded.neg,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "提交失败");
    }
    if (!promptTemplateEl.value) promptEl.value = "";
    const warn = data.warning ? `${data.warning} ` : "";
    const parts = [];
    if (expanded.used && expanded.label) parts.push(`本次风格：${expanded.label}`);
    if (expanded.sceneLabel) parts.push(`场景：${expanded.sceneLabel}`);
    if (expanded.cameraLabel) parts.push(`镜头：${expanded.cameraLabel}`);
    if (expanded.faceLabel) parts.push(`脸型：${expanded.faceLabel}`);
    if (expanded.outfitHint) parts.push(`衣服：${expanded.outfitHint}…`);
    const pick = parts.length ? `${parts.join("，")}。` : "";
    setStatusMessage(`${warn}${pick}已加入队列（当前排第 ${data.queue_position} 位）`, { busy: true });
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

historyList.addEventListener(
  "loadedmetadata",
  (event) => {
    if (event.target.tagName !== "VIDEO") return;
    applyMediaLayout(event.target.closest(".history-item"));
  },
  true
);

historyTabsEl?.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-week]");
  if (!btn) return;
  const week = btn.getAttribute("data-week");
  if (!week || week === activeHistoryWeek) return;
  activeHistoryWeek = week;
  renderHistory(lastHistoryItems);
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
loadPromptTemplates().catch((err) => setStatusMessage(err.message || String(err), { error: true }));
