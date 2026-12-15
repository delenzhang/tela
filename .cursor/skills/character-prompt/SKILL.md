---
name: character-prompt
description: Writes and revises MiniMax-H3 character prompts for this workstation's webui (comfyui/prompt/*.md), including face/body reference tags, country outfit styles, and the failure modes that made renders look worse. Use when editing supermodel.md or another character prompt, adding a clothing style, debugging a muddy/plastic/AIGC-looking person video, or when the user mentions 人物提示词, 换装, 人脸参考, 身材参考, Face, Body, or 服装风格.
---

# Character prompt

Render flags and the local GPU live in [tela](../tela/SKILL.md). This skill only covers how person prompts are written, and which prompt changes made output worse.

Templates live in `comfyui/prompt/*.md`. The webui reads them on each `/api/prompts` request. After editing a file, the user reloads templates in the page. A server restart is only needed when `webui/server.py` changes.

## File shape

```markdown
# prompt
```
One English paragraph per beat. Tags: <Face 1>, <Body 1>. Slots: {outfit}, {scene}.
```
# negative_prompt
```
comma-separated English clauses
```

# default_style vs

# outfit:vs 维密
- one outfit sentence. / 同一套的中文，仍会进入提示词，保持一句。

# scene:vs 维密
- one backdrop sentence. / 一句中文。
```

- `# prompt` and `# negative_prompt` bodies are the fenced block, or the raw text when there is no fence. HTML comments and other `#` headings are not sent.
- `# <name>:<style> <label>` is an option list. One non-empty line is one option. `{name}` is replaced at submit time.
- `# default_style <key>` is the style selected when the page opens.
- `{outfit}` and `{scene}` are drawn from the same style. "随机风格" first picks a style that has options, then one line from each list.

## What actually looked good

Compared from `webui/data/*.log` on 2026-12-10 and the early 2026-12-11 runs:

| | Good (12-10, and 12-11 01:50) | Worse (12-11 from 02:05 on) |
|---|---|---|
| Sampler | `lcm` + Pika LoRA `:branch` | `euler` 25-step, `--lora none` |
| CFG | `1.0`, no negative | `1.5` plus a long negative |
| Size | `720x1280` (or `1920x1088` landscape), 141 frames, one pass | `1088x1920` portrait, windowed 90/22 |
| Prompt | short, one language | ~2800 chars, every line repeated in Chinese |
| Refs | none, or one face | face + body, both at `:0.35mp` |

Default the page to **快速 · LCM 6 步 + Pika LoRA**, `1080x1920` (竖屏 1080P), 141 frames, seed `-1`, audio none. On this 8 GB INT4 stack the fast sampler is sharper than the 25-step base model. Leave the size default on 1080P.

## Problems to avoid

1. **Do not send the prompt twice.** The whole fenced `# prompt` block is the prompt. A Chinese mirror under every English paragraph doubled length and diluted the face, clothes, and action. Keep one language inside the fence. Put translation notes outside it, in an HTML comment.
2. **Do not raise CFG or attach a long negative on the fast path.** Pika LoRA is distilled at CFG 1.0. CFG 1.5 plus a negative list of "plastic skin, flicker, CGI" pushed saturation and plastic skin, and made the clip look more synthetic. The webui drops the negative in fast mode and while windowing. Anything that must hold on the fast path goes in the positive prompt.
3. **Do not call the no-LoRA 25-step path "higher quality" on this machine.** It is the only path where a negative prompt applies (single pass, CFG 1.5), and it was slower and muddier. Name it as the base model without the Pika LoRA.
4. **The page default stays 1080P portrait** (`1080x1920`, engine renders `1088x1920`). At 141 frames that exceeds the 8 GB single pass and is split into 90-frame windows. Do not switch the default to `720x1280`. That smaller size stays one pass, and is only used when the user picks it.
5. **凸点 is drawn when the positive prompt asks for breast anatomy under thin cloth.** `38F`, `Victoria's Secret` bralette/satin, cleavage, pasties, and the words nipple / poke-through / 凸点 all put a point on the bust. The fast path drops the negative, so those words never suppress it. Write a structured opaque boned bodice that covers the entire bust as one smooth shell, neckline no lower than the top of the cups. Do not write cleavage, bralette, camisole, pasties, 38F, or nipple in the positive prompt or in `{outfit}` lines.
6. **Say what a body reference is allowed to contribute.** A full-body photo also contains a face, hair, clothes, and a background. Without "take only the body shape from `<Body 1>`; the face always comes from `<Face 1>`", the body photo's identity leaks in.
7. **Reference tags are not optional syntax.** `<Face 1>` / `<Body 1>` become `<Picture K>`, faces first, then bodies. `<Face>` means `<Face 1>`. Uploading one face and writing `<Face 2>` is an error. Uploading nothing is allowed: the missing tag becomes "a real woman appearing on camera", and negative clauses that mention the missing tag are removed. Tell the user which refs were skipped.
8. **`:0.35mp` refs discard skin detail** before the model sees them. Use them to hold identity, and describe skin in the prompt. Do not expect a 0.35 MP sheet to carry texture.
9. **Option lines are injected whole**, including the text after ` / `. Keep each outfit and scene to one sentence per language, or the random draw reintroduces problem 1.
10. **A pile of `never` clauses fights the subject.** State the shot, the person, the clothes, and the action first. Put hard constraints in a short following sentence, not a second copy of the whole prompt.
11. **The woman is European, East Asian, or Eurasian only.** In the positive prompt, one short sentence: fair, light-olive, or warm beige skin, and features that read as white, East Asian (黄种人), or mixed European–East Asian. She does not read as Black or of African descent: no dark-brown or black skin, no Sub-Saharan features, no afro-textured hair. 混血 means that Eurasian mix only. A negative clause does not hold on the fast path, so this sentence has to be in the positive prompt, next to the person, before the outfit. Outfit and scene lines describe clothes and the LED poster only—never skin, ancestry, or hair texture.
12. **No reference photo means a real person on camera.** One short positive sentence: live footage of an actual woman in the room, visible pores, slight facial asymmetry, moist eyes, ordinary skin, continuous human motion under the venue's own light. Do not add another "no plastic skin, no CGI, no AI video" list. That wording made clips look more synthetic. The fast path only keeps the positive sentence.
13. **Default clothes stay glamorous runway looks** under `# outfit:vs`, randomized per generate. Each line is a structured opaque boned bodice covering the whole bust. Do not bring back bralettes, cleavage, thin satin on the bust, or pasties.

## Editing checklist

- Change `comfyui/prompt/<name>.md`, not a one-off string in the page.
- New style: copy one `# outfit:<key> 名称` block and one `# scene:<key> 名称` block. Set `# default_style` only when the user wants that style on open.
- Leave `<Face 1>` and `<Body 1>` in the template so the same file works with or without uploads. With no upload, those tags become "a real woman appearing on camera", and the live-action sentence is what keeps her a filmed person.
- Keep the European / East Asian / Eurasian sentence in the positive prompt. Do not drop it when shortening, and do not move it into the negative.
- After a texture complaint, read the job's `webui/data/<id>.log` `CMD:` line before rewriting the prompt. Check sampler, LoRA, CFG, negative, size, window flags, and prompt length first.
