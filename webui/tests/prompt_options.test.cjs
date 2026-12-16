// Run with node --test webui/tests/prompt_options.test.cjs. No GPU or running server needed.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../..");
const templates = JSON.parse(execFileSync(process.env.PYTHON || "python", ["-B", "-c",
  "import json; from webui import server; print(json.dumps(server.load_prompts()))",
], { cwd: root, env: { ...process.env, TELA_WEBUI_PROMPTS: path.join(root, "comfyui/prompt") } }));
const app = readFileSync(path.join(root, "webui/static/app.js"), "utf8");

// Exercise the real change handlers and capture the request instead of enqueueing a render.
async function studio(prompts = templates) {
  function element() {
    return {
      value: "", innerHTML: "", classList: { add() {}, toggle() {}, contains: () => false },
      addEventListener(type, handler) { this[type] = handler; },
      querySelector: element, closest: () => null,
      options() { return [...this.innerHTML.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]); },
      select(value) {
        if (value) assert.ok(this.options().includes(value), `Unavailable: ${value}`);
        this.value = value;
        this.change();
      },
    };
  }
  const inputs = {};
  const document = {
    getElementById: (id) => inputs[id] ??= element(),
    querySelectorAll: () => ["face", "body"].map((refKind) => ({ ...element(), dataset: { refKind } })),
    addEventListener() {},
  };
  let job;
  async function fetch(url, options) {
    if (url === "/api/generate") job = JSON.parse(options.body);
    const data = url === "/api/prompts" ? { default: "supermodel", prompts } : { ok: true };
    return { ok: true, json: async () => data };
  }
  const ctx = vm.createContext({ document, fetch });
  await vm.runInContext(app, ctx);
  async function submit() {
    job = null;
    await inputs.generate.click();
    assert.ok(job, inputs.statusText.textContent);
    assert.doesNotMatch(job.prompt, /\{\w+\}|\||[\u4e00-\u9fff]/);
    return job.prompt;
  }
  return { ...inputs, submit, ctx };
}

test("all configured scenes: fixed choice, matching outfit and camera, random draws", async () => {
  const ui = await studio();
  const { promptTemplate, promptScene, promptStyle, promptCamera } = ui;
  for (const name of ["supermodel", "supermodel_makeup", "supermodel_offstage", "supermodel_selfie"]) {
    const tpl = templates.find((t) => t.name === name);
    promptTemplate.select(tpl.name);
    assert.equal(promptStyle.value, tpl.default_style);
    assert.equal(promptScene.value, "");
    assert.equal(promptCamera.value, "");
    const scenes = promptScene.options();
    const cameras = promptCamera.options();
    assert.equal(scenes.length, Object.values(tpl.vars).flatMap((g) => g.scene || []).length);
    assert.ok(scenes.length && cameras.length);
    for (const key of scenes) {
      promptStyle.select("");
      promptCamera.select("");
      promptScene.select(key);
      const style = key.split(":")[0];
      assert.equal(promptStyle.value, style);
      const group = tpl.vars[style];
      const raw = group.scene.find((s) => s.startsWith(key.slice(style.length + 1) + " "));
      const valid = promptCamera.options();
      assert.ok(valid.length);
      for (const camera of ["", ...valid]) {
        promptCamera.select(camera);
        const text = await ui.submit();
        assert.ok(text.includes(raw.split(" | ")[1]));
        assert.ok(group.outfit.some((o) => text.includes(o)));
        assert.ok(tpl.vars[""].camera.some((c) => {
          const [name, description] = c.split(" | ");
          return (camera ? camera === name : valid.includes(name)) && text.includes(description);
        }));
      }
    }
    promptStyle.select("");
    for (const camera of ["", ...cameras]) {
      promptCamera.select(camera);
      for (let i = 0; i < 12; i++) {
        const text = await ui.submit();
        assert.match(text, /38G/);
        const block = Object.values(tpl.vars).find((g) => g.outfit?.some((o) => text.includes(o)));
        const scene = block.scene.find((s) => text.includes(s.split(" | ")[1]));
        const shot = tpl.vars[""].camera.find((c) => text.includes(c.split(" | ")[1]));
        assert.ok(scene && shot);
        const allowed = scene.match(/\[([^\]]+)\]/)?.[1].split(", ");
        assert.ok(!allowed || allowed.includes(shot.split(" | ")[0]));
      }
    }
  }
});

test("selection changes, reload, and face reference precedence", async () => {
  const ui = await studio();
  const { promptTemplate, promptStyle, promptScene, promptCamera, faceLock, faceMode } = ui;
  faceLock.innerHTML = `<option value="random">不固定</option><option value="fixed">固定</option>`;
  faceLock.value = "random";
  promptTemplate.select("supermodel_selfie");
  assert.equal(faceMode.disabled, true);
  promptCamera.select("对镜全身自拍");
  assert.deepEqual(promptScene.options(), ["selfie:化妆间对镜自拍"]);
  promptCamera.select("");
  promptScene.select("selfie:豪车夜景自拍");
  assert.deepEqual(promptCamera.options(), ["前置手持自拍近中景"]);
  promptCamera.select("前置手持自拍近中景");
  faceLock.select("fixed");
  assert.equal(faceMode.disabled, false);
  faceMode.select(faceMode.options().find((key) => key.startsWith("pick:日本")));
  await ui.ctx.loadPromptTemplates();
  assert.equal(faceLock.value, "fixed");
  assert.equal(promptScene.value, "selfie:豪车夜景自拍");
  assert.equal(promptCamera.value, "前置手持自拍近中景");
  promptTemplate.select("supermodel_offstage");
  assert.equal(promptScene.value, "");
  assert.equal(promptCamera.value, "");
  promptScene.select("street:米兰广场漫步");
  assert.equal(promptStyle.value, "street");
  promptStyle.select("");
  assert.equal(promptScene.value, "");
  promptCamera.select("侧前45°移动镜头");
  promptStyle.select("suite");
  assert.equal(promptCamera.value, "");
  assert.ok(promptScene.options().every((key) => key.startsWith("suite:")));
  assert.match(await ui.submit(), /Japanese/);
  vm.runInContext("refGroups.face.items.push({name:'ref'}); renderRefPreviews('face')", ui.ctx);
  assert.equal(faceLock.value, "fixed");
  assert.equal(faceLock.disabled, true);
  assert.equal(faceMode.disabled, true);
  const text = await ui.submit();
  assert.match(text, /<Face 1>/);
  assert.doesNotMatch(text, /Japanese/);
  vm.runInContext("refGroups.face.clear.click()", ui.ctx);
  assert.equal(faceLock.disabled, false);
  assert.equal(faceMode.disabled, false);
  assert.match(await ui.submit(), /Japanese/);
});

test("bad camera metadata is isolated; manual prompts only add a face when requested", async () => {
  const bad = { name: "bad", styles: [], vars: { "": { scene: ["测试 [未知] | sample scene"] } } };
  const ui = await studio([bad, ...templates]);
  ui.faceLock.innerHTML = `<option value="random">不固定</option><option value="fixed">固定</option>`;
  assert.match(ui.promptConfigHint.textContent, /bad/);
  assert.ok(!ui.promptTemplate.options().includes("bad"));
  assert.match(await ui.submit(), /38G/);
  ui.promptTemplate.select("");
  ui.faceLock.select("fixed");
  assert.equal(ui.prompt.value, "");
  ui.prompt.value = "A city skyline";
  assert.equal(await ui.submit(), "A city skyline");
  ui.prompt.value = "A fashion model";
  ui.faceLock.select("random");
  assert.match(await ui.submit(), /Distinct model appearance/);
});

test("random offstage choices cycle through styles and all corresponding scenes", async () => {
  const ui = await studio();
  ui.promptTemplate.select("supermodel_offstage");
  ui.prompt.value = "{scene} / {outfit} / {scene}";
  const styles = new Set();
  const scenes = new Set();
  for (let i = 0; i < 8; i++) {
    const result = ui.ctx.expandTemplateVars(ui.prompt.value, "");
    const [first, , last] = result.prompt.split(" / ");
    assert.equal(first, last);
    styles.add(result.label);
    scenes.add(result.sceneLabel);
    if (i === 3) assert.equal(styles.size, 4);
  }
  assert.equal(scenes.size, 8);
});

test("new anti-AI supermodel templates: styles, cameras, audio defaults, and clean expansion", async () => {
  const ui = await studio();
  const { promptTemplate, promptScene, promptStyle, promptCamera, audio } = ui;
  audio.innerHTML = `<option value="none">无声</option><option value="generate">生成环境音</option>`;
  audio.value = "none";

  for (const name of ["supermodel_vlog", "supermodel_studio", "supermodel_paparazzi"]) {
    const tpl = templates.find((t) => t.name === name);
    assert.ok(tpl, `Missing template ${name}`);
    promptTemplate.select(tpl.name);
    assert.equal(audio.value, "generate");
    assert.equal(promptStyle.value, tpl.default_style);
    const scenes = promptScene.options();
    const cameras = promptCamera.options();
    assert.equal(scenes.length, Object.values(tpl.vars).flatMap((g) => g.scene || []).length);
    assert.ok(scenes.length >= 6 && cameras.length >= 3);

    for (const key of scenes) {
      promptStyle.select("");
      promptCamera.select("");
      promptScene.select(key);
      const style = key.split(":")[0];
      assert.equal(promptStyle.value, style);
      const group = tpl.vars[style];
      const raw = group.scene.find((s) => s.startsWith(key.slice(style.length + 1) + " "));
      const valid = promptCamera.options();
      assert.ok(valid.length);
      for (const camera of ["", ...valid]) {
        promptCamera.select(camera);
        const text = await ui.submit();
        assert.doesNotMatch(text, /38G/);
        assert.ok(text.includes(raw.split(" | ")[1]));
        assert.ok(group.outfit.some((o) => text.includes(o)));
        assert.ok(tpl.vars[""].camera.some((c) => {
          const [camName, description] = c.split(" | ");
          return (camera ? camera === camName : valid.includes(camName)) && text.includes(description);
        }));
      }
    }
  }

  // Switching back to a silent template restores audio=none until user overrides audio.
  promptTemplate.select("supermodel");
  assert.equal(audio.value, "none");
  audio.select("none");
  promptTemplate.select("supermodel_vlog");
  assert.equal(audio.value, "none");
});
