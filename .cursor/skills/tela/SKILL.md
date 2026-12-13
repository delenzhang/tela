---
name: tela
description: Drives the local sfumato-ai/tela MiniMax-H3 engine on this Windows workstation (dist/tela/bin/tela.exe, models/, RTX 4060 Laptop 8 GB) to render Ref2VA character swaps, image-to-video, multi-reference video, and stills, and to run tela doctor, tela serve, or the webui prompt studio. Use when the user asks to generate or render a video/image with tela, write MiniMax-H3 prompts, pick tela flags, check tela readiness, debug a tela render log, or mentions 短剧, 生成视频, 换脸, 参考图, Ref2VA, MiniMax-H3, or tela.
---

# tela on this workstation (Cursor)

Full CLI/HTTP reference for every task, flag, and model: [skills/tela/SKILL.md](../../../skills/tela/SKILL.md). Read it when a request needs anything beyond the local recipes below (FL2VA, pi-H3, H3-Image, Viggle Remake, `tela quantize`, NVFP4).

## Local environment

| Item | Value |
|---|---|
| Shell | PowerShell (use `;` not `&&`, backtick `` ` `` for line continuation) |
| Binary | `D:\ai\duanju\tela\dist\tela\bin\tela.exe` (override: `$env:TELA_EXE`) |
| Models | `D:\ai\duanju\tela\models` (always pass `--models`) |
| GPU | RTX 4060 Laptop, `sm_89`, 8 GB → always `--vram-budget 8gb` |
| Installed DiT | `minimax-h3-ref2va-int4.safetensors` only (W4A8) |
| Installed LoRA | `pika_h3_flex_ref2va_v1_bf16.safetensors` (must be `:branch` on INT4) |
| Not installed | FL2VA, H3-Image, image VAE, pi-H3, Viggle, NVFP4 (NVFP4 needs `sm_120`, never usable here) |

Before any render, verify readiness:

```powershell
$tela = "D:\ai\duanju\tela\dist\tela\bin\tela.exe"
& $tela --version
& $tela doctor --json --models D:\ai\duanju\tela\models
```

If a request needs a model that is not installed, tell the user which file to download (see the full reference) instead of attempting the render.

## Base command (verified on this machine)

Every local render starts from this argument list; then add the task-specific flags.

```powershell
$tela = "D:\ai\duanju\tela\dist\tela\bin\tela.exe"
$base = @(
  "render", "--models", "D:\ai\duanju\tela\models",
  "--checkpoint", "minimax-h3-ref2va-int4.safetensors",
  "--quant", "dit=w4a8", "--quant", "vae-video-dec=int8",
  "--spark", "on", "--vram-budget", "8gb", "--preview", "off",
  "--lora", "none", "--lora", "pika_h3_flex_ref2va_v1_bf16.safetensors:1.0:branch"
)
```

Sampler choice:
- **Fast (default):** `--sampler lcm` (6-step, needs the Pika LoRA, which is always attached above).
- **Standard quality:** replace the two `--lora` entries in `$base` with a single `--lora none`, then `--sampler euler --knots 1.0,0.986,0.972,0.957,0.940,0.923,0.905,0.885,0.864,0.842,0.818,0.792,0.765,0.735,0.702,0.667,0.628,0.585,0.538,0.486,0.429,0.364,0.290,0.207,0.111,0.0`

## Recipes

Write prompts to a UTF-8 file and pass `--prompt "@<abs path>"`; never inline long prompts in PowerShell. Use absolute paths for `--ref`, prompt files, and `-o`.

**Image-to-video / face reference (most common):**

```powershell
& $tela @base --sampler lcm --cfg 1.0 `
  --ref "D:\abs\face.png:0.35mp" --size 720x1280 --frames 141 --audio generate --seed -1 `
  --prompt "@D:\abs\prompt.txt" -o "D:\abs\out.mp4"
```

**Character swap onto a guide video:** add `--ref "D:\abs\guide.mp4"` after the image ref and use `--audio forced`; the prompt must reference `<Picture 1>` and `<Video 1>`.

**Multi-reference:** repeat `--ref` per image; they map to `<Picture 1>`, `<Picture 2>`, ... in order.

**Still image:** output to `.png`; tela auto-sets `--frames 1 --audio none`. Use `--size 1216x1664` or smaller.

## 8 GB constraints (learned from webui runs)

- `--frames` must be `1` or `17k + 5` (`73`, `90`, `124`, `141`, ...); `--size` W and H must be multiples of 32 (render at the rounded-up size and crop with ffmpeg if the user needs an exact size).
- Single pass overflows 8 GB above ~1.5 MP per frame or when `W*H*latent_frames > 40,000,000` (`latent_frames = (frames-1)/4 + 1`), and for `--frames > 141`. In those cases add `--window-frames 90 --window-overlap 22 --window-blend auto`.
- Never combine the Pika LoRA / `lcm` with `--cfg > 1.0`: the LoRA is CFG-distilled, so CFG + `--prompt-neg` oversaturates, oversharpens, and gives plastic skin. Negative prompts are only valid on the standard path (`--lora none --sampler euler` + 25-step knots) with `--cfg 1.5`.
- Windowed renders require `--cfg 1.0`: drop `--prompt-neg` when windowing.
- Reference images at `:0.35mp` keep VRAM in budget; larger refs risk OOM.
- Expect `text_weights_pin_fallback reason=host_ram_budget` in logs: the 25.6 GB text encoder streams from mmap on this machine. That is normal here, not a failure.

## Prompting

For Ref2VA swaps and multi-ref edits, never send a one-sentence prompt: at `cfg=1.0` it tends to copy `<Video 1>` unchanged. Use the six-section structure (`subject_definitions`, `summary`, `retention_analysis`, `detailed_description`, `overall_soundscape`, `non_diegetic_music`) shown in the full reference. Spoken lines go in `<d>[English] ...</d>`; for other languages, check the official MiniMax-H3 prompt guide (linked in the full reference) for the exact language tag. When refs are attached, the prompt must name `<Picture N>` and state which identity features are preserved.

## Webui prompt studio

`webui/server.py` wraps the same base command with a job queue, history, and live progress:

```powershell
python D:\ai\duanju\tela\webui\server.py   # http://127.0.0.1:7860
```

Per-job logs (with the exact `CMD:` line) live in `webui/data/<job_id>.log`; outputs in `webui/outputs/`. When debugging a failed job, read its log first and reproduce with the logged command.

## Running renders from the agent

Renders take minutes. Launch with the Shell tool in the background (`block_until_ms: 0`), then poll with `AwaitShell`. After completion, check the trailing `[tela:perf]` line and report any `[tela:perf:warn]`, unexpected `OFF(<reason>)` fusions, or `heap_parks > 0`. Report the output path to the user.
