#!/usr/bin/env python3
"""Local tela prompt studio: queued video generation with live progress & history."""

from __future__ import annotations

import base64
import json
import os
import re
import socket
import subprocess
import threading
import time
import uuid
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
STATIC = ROOT / "static"
OUTPUTS = ROOT / "outputs"
DATA = ROOT / "data"
REFS = DATA / "refs"
HISTORY_FILE = DATA / "history.json"

TELA_EXE = Path(os.environ.get("TELA_EXE", REPO / "dist" / "tela" / "bin" / "tela.exe"))
MODELS_DIR = Path(os.environ.get("TELA_MODELS", REPO / "models"))
TOKENIZER_DIR = Path(os.environ.get("TELA_TOKENIZER", REPO / "native" / "assets" / "qwen2-tokenizer"))
PROMPTS_DIR = Path(os.environ.get("TELA_WEBUI_PROMPTS", REPO / "comfyui" / "prompt"))
DEFAULT_PROMPT = os.environ.get("TELA_WEBUI_DEFAULT_PROMPT", "supermodel")
HOST = os.environ.get("TELA_WEBUI_HOST", "0.0.0.0")
PORT = int(os.environ.get("TELA_WEBUI_PORT", "7860"))
DEFAULT_SIZE = os.environ.get("TELA_WEBUI_SIZE", "1080x1920")
DEFAULT_FRAMES = int(os.environ.get("TELA_WEBUI_FRAMES", "141"))
VRAM_BUDGET = os.environ.get("TELA_WEBUI_VRAM", "8gb")

CHECKPOINT = "minimax-h3-ref2va-int4.safetensors"
LORA = "pika_h3_flex_ref2va_v1_bf16.safetensors:1.0:branch"

# Ref2VA Euler 25-step schedule (same as docs/cli.md / skills/tela).
EULER25_KNOTS = (
    "1.0,0.986,0.972,0.957,0.940,0.923,0.905,0.885,0.864,0.842,0.818,0.792,"
    "0.765,0.735,0.702,0.667,0.628,0.585,0.538,0.486,0.429,0.364,0.290,0.207,0.111,0.0"
)
QUALITY_MODES = frozenset({"fast", "standard"})
# Above this frame count tela enables context windowing (8GB); CFG must stay 1.0.
WINDOWING_FRAME_THRESHOLD = 141
# pixels x latent frames above which single-pass overflows the 8GB budget
# (1088x1920x141f measured at ~9.5 GiB vs 6.9 GiB available).
WINDOW_LOAD_LIMIT = int(os.environ.get("TELA_WEBUI_WINDOW_LOAD", "40000000"))
WINDOW_PIXEL_LIMIT = int(os.environ.get("TELA_WEBUI_WINDOW_PIXELS", "1500000"))
WINDOW_FRAMES = 90
WINDOW_OVERLAP = 22
RENDER_MODES = frozenset({"auto", "single", "window"})


def neg_status(prompt_neg: str, quality: str, windowed: bool) -> str | None:
    # The 6-step Pika LoRA is CFG-distilled: cfg > 1.0 oversaturates and oversharpens.
    if not prompt_neg:
        return None
    if quality != "standard":
        return "skipped_fast"
    return "skipped_window" if windowed else "applied"


def size_pixels(size: str) -> int:
    m = re.fullmatch(r"(\d+)[xX](\d+)", size)
    if m:
        return align_up_32(int(m.group(1))) * align_up_32(int(m.group(2)))
    mp = re.fullmatch(r"(\d+(?:\.\d+)?)[mM][pP]", size)
    return int(float(mp.group(1)) * 1_000_000) if mp else 0


def plan_render(size: str, frames: int, mode: str) -> dict[str, Any]:
    latent_frames = (frames - 1) // 4 + 1
    forced_reason = None
    if frames > WINDOWING_FRAME_THRESHOLD:
        forced_reason = "long"
    elif (
        size_pixels(size) > WINDOW_PIXEL_LIMIT
        or size_pixels(size) * latent_frames > WINDOW_LOAD_LIMIT
    ):
        forced_reason = "vram"
    windowed = forced_reason is not None or (mode == "window" and frames > WINDOW_FRAMES)
    explicit = windowed and frames > WINDOW_FRAMES
    windows = 0
    if explicit:
        step = WINDOW_FRAMES - WINDOW_OVERLAP
        windows = 1 + -(-(frames - WINDOW_FRAMES) // step)
    return {
        "windowed": windowed,
        "forced_reason": forced_reason,
        "explicit_windows": explicit,
        "windows": windows,
    }

lock = threading.Lock()
queue_cond = threading.Condition(lock)
state: dict[str, Any] = {
    "busy": False,
    "current": None,
    "queue": [],
    "history": [],
}

RE_WINDOW_STEP = re.compile(r"window_step\s+window=(\d+)/(\d+)\s+step=(\d+)/(\d+)")
RE_CONTEXT_WIN = re.compile(r"context_window\b.*\bwindows=(\d+)")


def lan_urls(port: int) -> list[str]:
    urls = [f"http://127.0.0.1:{port}/"]
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            ip = sock.getsockname()[0]
        if ip and not ip.startswith("127."):
            urls.append(f"http://{ip}:{port}/")
    except Exception:
        pass
    return urls


def ensure_dirs() -> None:
    OUTPUTS.mkdir(parents=True, exist_ok=True)
    DATA.mkdir(parents=True, exist_ok=True)
    REFS.mkdir(parents=True, exist_ok=True)
    STATIC.mkdir(parents=True, exist_ok=True)


def load_history() -> list[dict[str, Any]]:
    if not HISTORY_FILE.exists():
        return []
    try:
        data = json.loads(HISTORY_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def save_history(items: list[dict[str, Any]]) -> None:
    HISTORY_FILE.write_text(
        json.dumps(items, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def public_status() -> dict[str, Any]:
    now = time.time()
    with lock:
        current = None
        if state["current"] is not None:
            current = dict(state["current"])
            started_ts = current.get("started_at_ts")
            if started_ts is not None:
                current["elapsed_s"] = round(max(0.0, now - started_ts), 1)
            current.pop("started_at_ts", None)
        queue_items = [
            {k: v for k, v in item.items() if k != "started_at_ts"}
            for item in state["queue"]
        ]
        history_items = [
            {k: v for k, v in item.items() if k != "started_at_ts"}
            for item in state["history"]
        ]
        return {
            "busy": state["busy"],
            "current": current,
            "queue": queue_items,
            "history": history_items,
            "defaults": {
                "size": DEFAULT_SIZE,
                "frames": DEFAULT_FRAMES,
                "seed": -1,
                "audio": "none",
                "quality": "fast",
                "render_mode": "auto",
            },
            "window_plan": {
                "load_limit": WINDOW_LOAD_LIMIT,
                "pixel_limit": WINDOW_PIXEL_LIMIT,
                "long_frames": WINDOWING_FRAME_THRESHOLD,
                "window_frames": WINDOW_FRAMES,
                "window_overlap": WINDOW_OVERLAP,
            },
            "gpu_hint": f"vram-budget={VRAM_BUDGET}",
        }


MAX_REFS = 4
# Faces come first in --ref order, so <Face N> -> <Picture N>, <Body N> -> <Picture faces+N>.
REF_KINDS = {"face": "人脸", "body": "身材"}
REF_TAG = re.compile(r"<(Face|Body)(?:\s*(\d+))?>", re.IGNORECASE)
REF_HINTS = {
    "face": "Keep the person's exact face, facial features, hair, and identity from {tags}.",
    "body": "Match the body shape, proportions, and figure from {tags}, without copying the face from {tags}.",
}


REF_FALLBACK = {"face": "a real woman appearing on camera", "body": "a real woman appearing on camera"}
REF_DIRECTIVE_START = re.compile(
    r"^(?:Use the exact|Match(?:\s+only)?|Follow the exact|Take only|Keep the person's exact)\b",
    re.IGNORECASE,
)


def strip_missing_ref_directives(text: str, slots: dict[str, list[int]]) -> str:
    """Drop standalone ref-matching directives when no image was uploaded for that kind."""
    paragraphs: list[str] = []
    for para in text.split("\n"):
        if not para.strip():
            paragraphs.append("")
            continue
        sentences = re.split(r"(?<=[.!?。！？])\s+", para.strip())
        kept = [
            s
            for s in sentences
            if s
            and not (
                REF_DIRECTIVE_START.match(s)
                and any(not slots[m.group(1).lower()] for m in REF_TAG.finditer(s))
            )
        ]
        if kept:
            paragraphs.append(" ".join(kept))
    return re.sub(r"\n{3,}", "\n\n", "\n".join(paragraphs)).strip()


def ref_kinds_of(job: dict[str, Any]) -> list[str]:
    files = job.get("ref_files") or []
    return list(job.get("ref_kinds") or ["face"] * len(files))


def missing_ref_kinds(text: str, kinds: list[str]) -> list[str]:
    present = set(kinds)
    seen: list[str] = []
    for m in REF_TAG.finditer(text):
        kind = m.group(1).lower()
        if kind not in present and kind not in seen:
            seen.append(kind)
    return seen


def resolve_ref_tags(text: str, kinds: list[str], *, is_neg: bool = False) -> str:
    """Rewrite <Face N> / <Body N> placeholders into tela's <Picture K> indices.

    If a ref kind has 0 uploaded images, omit standalone ref-matching directives or
    gracefully fall back so templates work cleanly without uploaded photos. Still raise
    if the user uploaded some images of that kind but referenced an out-of-range index.
    """
    slots = {kind: [i + 1 for i, k in enumerate(kinds) if k == kind] for kind in REF_KINDS}

    if is_neg:
        parts = re.split(r"([,，])", text)
        kept: list[str] = []
        i = 0
        while i < len(parts):
            chunk = parts[i]
            sep = parts[i + 1] if i + 1 < len(parts) else ""
            i += 2
            has_missing = any(not slots[m.group(1).lower()] for m in REF_TAG.finditer(chunk))
            if has_missing:
                continue
            if kept and not kept[-1].endswith((",", "，")):
                kept.append(sep or ", ")
            kept.append(chunk)
            if sep:
                kept.append(sep)
        text = "".join(kept).strip(" ,，\n")
    else:
        text = strip_missing_ref_directives(text, slots)

    def sub(m: re.Match[str]) -> str:
        kind = m.group(1).lower()
        n = int(m.group(2) or 1)
        if not slots[kind]:
            return REF_FALLBACK[kind]
        if not 1 <= n <= len(slots[kind]):
            raise ValueError(
                f"提示词引用了 {m.group(0)}，但只上传了 {len(slots[kind])} 张{REF_KINDS[kind]}参考图"
            )
        return f"<Picture {slots[kind][n - 1]}>"

    return REF_TAG.sub(sub, text)


def ref_prompt(prompt: str, kinds: list[str]) -> str:
    resolved = resolve_ref_tags(prompt, kinds)
    if "<Picture" in prompt:
        return resolved
    hints = []
    for kind, hint in REF_HINTS.items():
        mentioned = any(m.group(1).lower() == kind for m in REF_TAG.finditer(prompt))
        idx = [i + 1 for i, k in enumerate(kinds) if k == kind]
        if idx and not mentioned:
            hints.append(hint.format(tags=", ".join(f"<Picture {i}>" for i in idx)))
    return "\n\n".join([resolved, *hints])


def save_ref_images(job_id: str, raw_refs: Any, kind: str) -> list[str]:
    if not raw_refs:
        return []
    if not isinstance(raw_refs, list):
        raise ValueError(f"{kind}_refs 必须是数组")
    label = REF_KINDS[kind]
    ext_map = {
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/webp": ".webp",
        "image/bmp": ".bmp",
    }
    saved: list[str] = []
    for idx, item in enumerate(raw_refs, start=1):
        data_url = item.get("data_url") if isinstance(item, dict) else str(item)
        if not isinstance(data_url, str) or not data_url.startswith("data:image/"):
            raise ValueError(f"第 {idx} 张{label}参考图格式无效")
        m = re.match(r"^data:(image/[a-zA-Z0-9.+-]+);base64,(.+)$", data_url, re.DOTALL)
        if not m:
            raise ValueError(f"第 {idx} 张{label}参考图不是有效的 base64 图片")
        mime = m.group(1).lower()
        ext = ext_map.get(mime)
        if not ext:
            raise ValueError(f"不支持的图片格式: {mime}（仅支持 png/jpg/webp/bmp）")
        raw_bytes = base64.b64decode(m.group(2))
        if len(raw_bytes) > 15 * 1024 * 1024:
            raise ValueError(f"第 {idx} 张{label}参考图超过 15MB 限制")
        filename = f"{job_id}_{kind}{idx}{ext}"
        dest = REFS / filename
        dest.write_bytes(raw_bytes)
        saved.append(filename)
    return saved


def enqueue_job(
    prompt: str,
    size: str,
    frames: int,
    seed: int,
    audio: str,
    face_refs: Any = None,
    body_refs: Any = None,
    quality: str = "fast",
    prompt_neg: str = "",
    render_mode: str = "auto",
) -> tuple[dict[str, Any], int]:
    prompt = prompt.strip()
    if not prompt:
        raise ValueError("请输入 prompt")
    if not TELA_EXE.exists():
        raise FileNotFoundError(f"找不到 tela 可执行文件: {TELA_EXE}")
    if not MODELS_DIR.exists():
        raise FileNotFoundError(f"找不到模型目录: {MODELS_DIR}")

    if quality not in QUALITY_MODES:
        raise ValueError("quality 仅支持 fast（快速）或 standard（质量优先）")
    if render_mode not in RENDER_MODES:
        raise ValueError("render_mode 仅支持 auto、single 或 window")
    plan = plan_render(size, frames, render_mode)
    prompt_neg = prompt_neg.strip()

    counts = {kind: len(refs) if isinstance(refs, list) else 0 for kind, refs in (("face", face_refs), ("body", body_refs))}
    if sum(counts.values()) > MAX_REFS:
        raise ValueError(f"人脸 + 身材参考图合计最多 {MAX_REFS} 张")
    kinds = ["face"] * counts["face"] + ["body"] * counts["body"]
    ref_prompt(prompt, kinds)
    status = neg_status(prompt_neg, quality, plan["windowed"])
    if status == "applied":
        resolve_ref_tags(prompt_neg, kinds, is_neg=True)

    job_id = time.strftime("%Y%m%d_%H%M%S") + "_" + uuid.uuid4().hex[:8]
    ref_files = save_ref_images(job_id, face_refs, "face") + save_ref_images(job_id, body_refs, "body")
    job: dict[str, Any] = {
        "id": job_id,
        "prompt": prompt,
        "prompt_neg": prompt_neg,
        "neg_status": status,
        "quality": quality,
        "render_mode": "window" if plan["windowed"] else "single",
        "windows": plan["windows"],
        "size": size,
        "frames": frames,
        "seed": seed,
        "audio": audio,
        "ref_files": ref_files,
        "ref_kinds": kinds,
        "ref_count": len(ref_files),
        "face_count": counts["face"],
        "body_count": counts["body"],
        "status": "queued",
        "progress": 0,
        "stage": "排队等待中",
        "created_at": int(time.time()),
        "started_at": None,
        "started_at_ts": None,
        "finished_at": None,
        "elapsed_s": 0.0,
        "error": None,
        "video_url": None,
        "filename": None,
    }
    with queue_cond:
        state["queue"].append(job)
        pos = len(state["queue"])
        queue_cond.notify()
    return {k: v for k, v in job.items() if k != "started_at_ts"}, pos


def update_progress(job_id: str, progress: int | None = None, stage: str | None = None) -> None:
    with lock:
        cur = state["current"]
        if not cur or cur.get("id") != job_id:
            return
        if progress is not None:
            cur["progress"] = max(cur.get("progress", 0), min(99, int(progress)))
        if stage is not None:
            cur["stage"] = stage


def parse_tela_line(job_id: str, line: str, has_crop: bool) -> None:
    s = line.strip()
    if not s:
        return
    if s.startswith("w4a4 self-contained") or s.startswith("dit_load"):
        update_progress(job_id, 5, "加载 DiT 模型权重")
        return
    if s.startswith("lora_branch attached") or "sfumato - tela" in s:
        update_progress(job_id, 10, "模型就绪，准备编码提示词")
        return
    if s.startswith("text_encoder") or s.startswith("text_weights"):
        update_progress(job_id, 14, "编码提示词中")
        return
    if s.startswith("codecs evicted text_encoder"):
        update_progress(job_id, 18, "提示词编码完成，准备采样")
        return
    m_win = RE_CONTEXT_WIN.search(s)
    if m_win:
        total_w = int(m_win.group(1))
        update_progress(job_id, 19, f"准备分段采样（共 {total_w} 个窗口）")
        return
    if s.startswith("dit_stream"):
        update_progress(job_id, 20, "视频扩散采样中")
        return
    m_step = RE_WINDOW_STEP.search(s)
    if m_step:
        w, total_w, step, total_s = (int(x) for x in m_step.groups())
        total_steps = max(1, total_w * total_s)
        done_steps = (w - 1) * total_s + step
        # Sampling occupies 20% -> 88%
        pct = 20 + int(round(68.0 * done_steps / total_steps))
        update_progress(job_id, pct, f"采样中 · 窗口 {w}/{total_w} · 第 {step}/{total_s} 步")
        return
    if s.startswith("video_vae loaded") or s.startswith("decode video_vae"):
        update_progress(job_id, 90, "VAE 视频解码中")
        return
    if s.startswith("stages ") or s.startswith("clip i="):
        if has_crop:
            update_progress(job_id, 94, "视频解码完成，准备裁剪尺寸")
        else:
            update_progress(job_id, 97, "正在封装 MP4")
        return


def align_up_32(value: int) -> int:
    return ((value + 31) // 32) * 32


def run_job(job: dict[str, Any]) -> None:
    job_id = str(job["id"])
    prompt = str(job["prompt"])
    size = str(job["size"])
    frames = int(job["frames"])
    seed = int(job["seed"])
    audio = str(job["audio"])
    quality = str(job.get("quality") or "fast")
    prompt_neg = str(job.get("prompt_neg") or "").strip()

    out_path = OUTPUTS / f"{job_id}.mp4"
    raw_out_path = out_path
    target_wh: tuple[int, int] | None = None
    render_size = size
    size_match = re.fullmatch(r"(\d+)[xX](\d+)", size)
    if size_match:
        tw, th = int(size_match.group(1)), int(size_match.group(2))
        rw, rh = align_up_32(tw), align_up_32(th)
        if (rw, rh) != (tw, th):
            render_size = f"{rw}x{rh}"
            target_wh = (tw, th)
            raw_out_path = OUTPUTS / f"{job_id}_raw.mp4"

    prompt_path = DATA / f"{job_id}_prompt.txt"
    log_path = DATA / f"{job_id}.log"
    started = time.time()
    has_crop = target_wh is not None
    ref_files: list[str] = list(job.get("ref_files") or [])
    kinds = ref_kinds_of(job)
    neg_path = DATA / f"{job_id}_neg.txt"
    try:
        ref_args: list[str] = []
        for rf in ref_files:
            ref_path = REFS / rf
            if not ref_path.exists():
                raise FileNotFoundError(f"参考图丢失: {rf}")
            ref_args.extend(["--ref", f"{ref_path}:0.35mp"])
        prompt_path.write_text(ref_prompt(prompt, kinds), encoding="utf-8")
        sampler_args: list[str]
        if quality == "standard":
            sampler_args = ["--lora", "none", "--sampler", "euler", "--knots", EULER25_KNOTS]
        else:
            sampler_args = ["--lora", "none", "--lora", LORA, "--sampler", "lcm"]
        plan = plan_render(size, frames, str(job.get("render_mode") or "auto"))
        windowed = plan["windowed"]
        use_neg = neg_status(prompt_neg, quality, windowed) == "applied"
        if use_neg:
            neg_path.write_text(resolve_ref_tags(prompt_neg, kinds, is_neg=True), encoding="utf-8")

        def build_cmd(with_neg: bool) -> list[str]:
            return [
                str(TELA_EXE),
                "render",
                "--models",
                str(MODELS_DIR),
                "--tokenizer",
                str(TOKENIZER_DIR),
                "--checkpoint",
                CHECKPOINT,
                "--quant",
                "dit=w4a8",
                "--quant",
                "vae-video-dec=int8",
                "--spark",
                "on",
                "--vram-budget",
                VRAM_BUDGET,
                *sampler_args,
                "--cfg",
                "1.5" if with_neg else "1.0",
                *(["--prompt-neg", f"@{neg_path}"] if with_neg else []),
                "--size",
                render_size,
                "--frames",
                str(frames),
                "--audio",
                audio,
                "--seed",
                str(seed),
                "--preview",
                "off",
                *ref_args,
                *(
                    [
                        "--window-frames",
                        str(WINDOW_FRAMES),
                        "--window-overlap",
                        str(WINDOW_OVERLAP),
                        "--window-blend",
                        "auto",
                    ]
                    if plan["explicit_windows"]
                    else []
                ),
                "--prompt",
                f"@{prompt_path}",
                "-o",
                str(raw_out_path),
            ]

        def run_tela(cmd: list[str], log: Any) -> tuple[int, bool]:
            log.write("CMD: " + " ".join(cmd) + "\n\n")
            log.flush()
            proc = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                cwd=str(REPO),
                text=True,
                encoding="utf-8",
                errors="replace",
                bufsize=1,
            )
            assert proc.stdout is not None
            cfg_window_conflict = False
            for line in proc.stdout:
                log.write(line)
                log.flush()
                if "CFG (--cfg > 1.0) is not supported with windowed" in line:
                    cfg_window_conflict = True
                parse_tela_line(job_id, line, has_crop)
            return proc.wait(), cfg_window_conflict

        start_stage = "启动渲染引擎（分片渲染）" if windowed else "启动渲染引擎"
        update_progress(job_id, 2, start_stage)
        returncode = -1
        with log_path.open("w", encoding="utf-8", errors="replace") as log:
            returncode, conflict = run_tela(build_cmd(use_neg), log)
            if returncode != 0 and use_neg and conflict:
                job["neg_status"] = "skipped_window"
                job["render_mode"] = "window"
                log.write("\nRETRY: 显存不足已自动分段，分段模式不支持负向描述，改用 CFG=1.0 重跑\n\n")
                update_progress(job_id, 2, "显存不足自动分段，已关闭负向描述重跑")
                returncode, _ = run_tela(build_cmd(False), log)

            if returncode == 0 and raw_out_path.exists() and target_wh is not None:
                tw, th = target_wh
                update_progress(job_id, 96, f"裁剪输出为 {tw}×{th}")
                ff_cmd = [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(raw_out_path),
                    "-vf",
                    f"crop={tw}:{th}",
                    "-c:v",
                    "libx264",
                    "-crf",
                    "16",
                    "-pix_fmt",
                    "yuv420p",
                    "-c:a",
                    "copy",
                    str(out_path),
                ]
                log.write("\nPOST-CROP: " + " ".join(ff_cmd) + "\n")
                log.flush()
                ff_proc = subprocess.run(
                    ff_cmd,
                    stdout=log,
                    stderr=subprocess.STDOUT,
                    cwd=str(REPO),
                    check=False,
                )
                returncode = ff_proc.returncode

        elapsed = round(time.time() - started, 2)
        if returncode != 0 or not out_path.exists():
            err = f"生成失败 (exit={returncode})"
            if log_path.exists():
                tail = log_path.read_text(encoding="utf-8", errors="replace")[-1200:]
                err = err + "\n" + tail
            finish_job(job_id, ok=False, error=err, elapsed=elapsed)
            return
        finish_job(
            job_id,
            ok=True,
            elapsed=elapsed,
            filename=out_path.name,
            video_url=f"/outputs/{out_path.name}",
        )
    except Exception as exc:  # noqa: BLE001
        finish_job(job_id, ok=False, error=str(exc), elapsed=round(time.time() - started, 2))
    finally:
        try:
            prompt_path.unlink(missing_ok=True)
        except Exception:
            pass
        if raw_out_path != out_path:
            try:
                raw_out_path.unlink(missing_ok=True)
            except Exception:
                pass


def finish_job(
    job_id: str,
    *,
    ok: bool,
    elapsed: float,
    error: str | None = None,
    filename: str | None = None,
    video_url: str | None = None,
) -> None:
    with lock:
        current = state["current"]
        if current and current.get("id") == job_id:
            current["status"] = "done" if ok else "error"
            current["progress"] = 100 if ok else current.get("progress", 0)
            current["stage"] = "完成" if ok else "失败"
            current["finished_at"] = int(time.time())
            current["elapsed_s"] = elapsed
            current["error"] = error
            current["filename"] = filename
            current["video_url"] = video_url
            record = {k: v for k, v in current.items() if k != "started_at_ts"}
            state["history"] = [record, *[h for h in state["history"] if h.get("id") != job_id]]
            state["current"] = None
        state["busy"] = False
        save_history(state["history"])


def worker_loop() -> None:
    while True:
        with queue_cond:
            while not state["queue"]:
                queue_cond.wait()
            job = state["queue"].pop(0)
            now = time.time()
            job["status"] = "running"
            job["started_at"] = int(now)
            job["started_at_ts"] = now
            job["progress"] = 1
            job["stage"] = "准备启动"
            state["current"] = job
            state["busy"] = True
        run_job(job)


def parse_json_body(handler: SimpleHTTPRequestHandler) -> dict[str, Any]:
    length = int(handler.headers.get("Content-Length", "0"))
    raw = handler.rfile.read(length) if length > 0 else b"{}"
    if not raw:
        return {}
    data = json.loads(raw.decode("utf-8"))
    if not isinstance(data, dict):
        raise ValueError("JSON body must be an object")
    return data


PROMPT_SECTIONS = {"prompt": "prompt", "negative_prompt": "prompt_neg"}


def section_body(lines: list[str]) -> str:
    body = "\n".join(lines)
    fenced = re.search(r"```[^\n]*\n(.*?)\n?```", body, re.S)
    return (fenced.group(1) if fenced else body).strip()


def parse_prompt_file(text: str) -> dict[str, Any]:
    """`# prompt` / `# negative_prompt` text sections, plus `# <var>[:<style> [label]]` option lists.

    Each non-empty line of a var section is one option; the client substitutes `{var}` with a
    random option from the chosen style (or from the style-less section).
    """
    texts: dict[str, list[str]] = {}
    var_lines: dict[tuple[str, str], list[str]] = {}
    labels: dict[str, str] = {}
    default_style = ""
    current: list[str] | None = None
    for line in text.splitlines():
        heading = re.fullmatch(r"#\s+(\w+)(?::([\w-]+))?(?:\s+(.+?))?\s*", line)
        if not heading:
            if current is not None:
                current.append(line)
            continue
        name, style, label = heading.group(1).lower(), (heading.group(2) or "").lower(), heading.group(3)
        if name == "default_style" and not style:
            default_style = (label or "").strip().lower()
            current = None
            continue
        if name in PROMPT_SECTIONS and not style:
            current = texts.setdefault(PROMPT_SECTIONS[name], [])
        else:
            current = var_lines.setdefault((name, style), [])
            if style:
                labels.setdefault(style, label or style)
    parsed: dict[str, Any] = {key: section_body(lines) for key, lines in texts.items()}
    variables: dict[str, dict[str, list[str]]] = {}
    for (name, style), lines in var_lines.items():
        options = [re.sub(r"^[-*]\s+", "", ln).strip() for ln in section_body(lines).splitlines()]
        options = [opt for opt in options if opt]
        if options:
            variables.setdefault(style, {})[name] = options
    parsed["vars"] = variables
    parsed["styles"] = [{"key": key, "label": labels[key]} for key in labels if key in variables]
    parsed["default_style"] = default_style if default_style in labels else ""
    return parsed


def load_prompts() -> list[dict[str, Any]]:
    if not PROMPTS_DIR.is_dir():
        return []
    prompts = []
    for path in sorted(PROMPTS_DIR.glob("*.md")):
        try:
            parsed = parse_prompt_file(path.read_text(encoding="utf-8-sig"))
        except (OSError, UnicodeDecodeError) as exc:
            print(f"[webui] skip prompt file {path.name}: {exc}", flush=True)
            continue
        if parsed.get("prompt"):
            prompts.append(
                {
                    "name": path.stem,
                    "prompt": parsed["prompt"],
                    "prompt_neg": parsed.get("prompt_neg", ""),
                    "vars": parsed["vars"],
                    "styles": parsed["styles"],
                    "default_style": parsed["default_style"],
                }
            )
    return prompts


def send_json(handler: SimpleHTTPRequestHandler, code: int, payload: dict[str, Any] | list[Any]) -> None:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(code)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    handler.wfile.write(body)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC), **kwargs)

    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[webui] {self.address_string()} - {fmt % args}")

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        if path == "/api/status":
            send_json(self, 200, public_status())
            return
        if path == "/api/history":
            send_json(self, 200, {"history": public_status()["history"]})
            return
        if path == "/api/prompts":
            send_json(self, 200, {"prompts": load_prompts(), "default": DEFAULT_PROMPT, "dir": str(PROMPTS_DIR)})
            return
        if path.startswith("/outputs/"):
            name = path[len("/outputs/") :]
            if not re.fullmatch(r"[A-Za-z0-9._-]+\.mp4", name):
                send_json(self, 400, {"ok": False, "error": "非法文件名"})
                return
            file_path = OUTPUTS / name
            if not file_path.exists():
                send_json(self, 404, {"ok": False, "error": "文件不存在"})
                return
            file_size = file_path.stat().st_size
            range_header = self.headers.get("Range")
            start, end = 0, file_size - 1
            status_code = 200
            if range_header:
                m = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header.strip())
                if m:
                    s_str, e_str = m.groups()
                    if s_str:
                        start = int(s_str)
                        end = int(e_str) if e_str else file_size - 1
                    elif e_str:
                        suffix = int(e_str)
                        start = max(0, file_size - suffix)
                        end = file_size - 1
                    if start >= file_size or start > end:
                        self.send_response(416)
                        self.send_header("Content-Range", f"bytes */{file_size}")
                        self.end_headers()
                        return
                    end = min(end, file_size - 1)
                    status_code = 206
            length = end - start + 1
            self.send_response(status_code)
            self.send_header("Content-Type", "video/mp4")
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(length))
            if status_code == 206:
                self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
            self.send_header("Cache-Control", "public, max-age=3600")
            self.end_headers()
            try:
                with file_path.open("rb") as fp:
                    fp.seek(start)
                    remaining = length
                    while remaining > 0:
                        chunk = fp.read(min(65536, remaining))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
            return
        if path in ("/", "/index.html"):
            self.path = "/index.html"
        return SimpleHTTPRequestHandler.do_GET(self)

    def end_headers(self) -> None:
        if not self.path.startswith("/outputs/") and not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        if path != "/api/generate":
            send_json(self, 404, {"ok": False, "error": "未知接口"})
            return
        try:
            body = parse_json_body(self)
            prompt = str(body.get("prompt", "")).strip()
            size = str(body.get("size") or DEFAULT_SIZE).strip()
            size_match = re.fullmatch(r"(\d+)[xX](\d+)", size)
            mp_match = re.fullmatch(r"(\d+(?:\.\d+)?)[mM][pP]", size)
            if size_match:
                width, height = (int(value) for value in size_match.groups())
                if width <= 0 or height <= 0 or width % 2 or height % 2:
                    raise ValueError("宽高必须是正偶数，例如 1920x1080 或 768x448")
                size = f"{width}x{height}"
            elif mp_match:
                mp_val = float(mp_match.group(1))
                if mp_val <= 0 or mp_val > 16.0:
                    raise ValueError("像素量需在 0..16mp 之间，例如 0.5mp")
                size = f"{mp_match.group(1)}mp"
            else:
                raise ValueError("size 格式应为 WxH 或 Xmp，例如 768x448 或 0.5mp")
            frames = int(body.get("frames") or DEFAULT_FRAMES)
            if frames < 5 or frames > 1433:
                raise ValueError("frames 需在 5..1433（约 0.2s..60s）")
            seed = int(body.get("seed", -1))
            audio = str(body.get("audio") or "none").strip().lower()
            if audio not in {"none", "generate"}:
                raise ValueError("audio 仅支持 none 或 generate")
            quality = str(body.get("quality") or "fast").strip().lower()
            prompt_neg = str(body.get("prompt_neg") or "")
            render_mode = str(body.get("render_mode") or "auto").strip().lower()
            job, pos = enqueue_job(
                prompt,
                size,
                frames,
                seed,
                audio,
                body.get("face_refs", body.get("refs")),
                body.get("body_refs"),
                quality,
                prompt_neg,
                render_mode,
            )
            payload: dict[str, Any] = {"ok": True, "job": job, "queue_position": pos}
            warnings: list[str] = []
            if render_mode == "single" and job["render_mode"] == "window":
                warnings.append("该分辨率/时长超出 8GB 单次渲染能力，已改为分片渲染。")
            missing = missing_ref_kinds(prompt, job.get("ref_kinds") or [])
            if missing:
                names = "、".join(REF_KINDS[k] for k in missing)
                warnings.append(f"未上传{names}参考图，已自动忽略对应占位符并按无图模式生成。")
            if job["neg_status"] == "skipped_fast":
                warnings.append("快速模式（LCM 蒸馏）固定 CFG=1.0，负向描述不会生效；需要负向请选「质量优先」。")
            elif job["neg_status"] == "skipped_window":
                warnings.append("分片渲染不支持负向描述，本次不会生效。")
            if warnings:
                payload["warning"] = "".join(warnings)
            send_json(self, 200, payload)
        except Exception as exc:  # noqa: BLE001
            send_json(self, 400, {"ok": False, "error": str(exc)})

    def do_DELETE(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        m_q = re.fullmatch(r"/api/queue/([A-Za-z0-9._-]+)", path)
        if m_q:
            job_id = m_q.group(1)
            with lock:
                before = len(state["queue"])
                state["queue"] = [it for it in state["queue"] if it.get("id") != job_id]
                if len(state["queue"]) == before:
                    send_json(self, 404, {"ok": False, "error": "队列中找不到该任务（可能已开始生成）"})
                    return
            send_json(self, 200, {"ok": True})
            return

        m = re.fullmatch(r"/api/history/([A-Za-z0-9._-]+)", path)
        if not m:
            send_json(self, 404, {"ok": False, "error": "未知接口"})
            return
        job_id = m.group(1)
        with lock:
            if state["busy"] and state["current"] and state["current"].get("id") == job_id:
                send_json(self, 400, {"ok": False, "error": "生成中的任务不能删除"})
                return
            keep = []
            removed = None
            for item in state["history"]:
                if item.get("id") == job_id:
                    removed = item
                else:
                    keep.append(item)
            if removed is None:
                send_json(self, 404, {"ok": False, "error": "记录不存在"})
                return
            state["history"] = keep
            save_history(keep)
            filename = removed.get("filename")
        if filename:
            try:
                (OUTPUTS / filename).unlink(missing_ok=True)
            except Exception:
                pass
        send_json(self, 200, {"ok": True})


def main() -> None:
    ensure_dirs()
    with lock:
        state["history"] = load_history()
        changed = False
        for item in state["history"]:
            if item.get("status") in ("running", "queued"):
                item["status"] = "error"
                item["error"] = "服务重启，上次任务中断"
                item["finished_at"] = int(time.time())
                changed = True
        if changed:
            save_history(state["history"])

    if not TELA_EXE.exists():
        print(f"[webui] WARNING: tela exe missing: {TELA_EXE}")
    if not MODELS_DIR.exists():
        print(f"[webui] WARNING: models dir missing: {MODELS_DIR}")

    threading.Thread(target=worker_loop, daemon=True).start()

    server = ThreadingHTTPServer((HOST, PORT), Handler)
    urls = lan_urls(PORT)
    print("[webui] tela prompt studio", flush=True)
    for u in urls:
        print(f"[webui] open -> {u}", flush=True)
    print(f"[webui] exe={TELA_EXE}", flush=True)
    print(f"[webui] models={MODELS_DIR}", flush=True)
    threading.Thread(target=lambda: webbrowser.open(urls[0]), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[webui] stopped", flush=True)


if __name__ == "__main__":
    main()
