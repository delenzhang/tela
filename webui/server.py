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
HOST = os.environ.get("TELA_WEBUI_HOST", "0.0.0.0")
PORT = int(os.environ.get("TELA_WEBUI_PORT", "7860"))
DEFAULT_SIZE = os.environ.get("TELA_WEBUI_SIZE", "1080x1920")
DEFAULT_FRAMES = int(os.environ.get("TELA_WEBUI_FRAMES", "141"))
VRAM_BUDGET = os.environ.get("TELA_WEBUI_VRAM", "8gb")

CHECKPOINT = "minimax-h3-ref2va-int4.safetensors"
LORA = "pika_h3_flex_ref2va_v1_bf16.safetensors:1.0:branch"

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
            },
            "gpu_hint": f"vram-budget={VRAM_BUDGET}",
        }


def save_ref_images(job_id: str, raw_refs: Any) -> list[str]:
    if not raw_refs:
        return []
    if not isinstance(raw_refs, list):
        raise ValueError("refs 必须是数组")
    if len(raw_refs) > 4:
        raise ValueError("最多上传 4 张人脸参考图")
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
            raise ValueError(f"第 {idx} 张参考图格式无效")
        m = re.match(r"^data:(image/[a-zA-Z0-9.+-]+);base64,(.+)$", data_url, re.DOTALL)
        if not m:
            raise ValueError(f"第 {idx} 张参考图不是有效的 base64 图片")
        mime = m.group(1).lower()
        ext = ext_map.get(mime)
        if not ext:
            raise ValueError(f"不支持的图片格式: {mime}（仅支持 png/jpg/webp/bmp）")
        raw_bytes = base64.b64decode(m.group(2))
        if len(raw_bytes) > 15 * 1024 * 1024:
            raise ValueError(f"第 {idx} 张参考图超过 15MB 限制")
        filename = f"{job_id}_ref{idx}{ext}"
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
    raw_refs: Any = None,
) -> tuple[dict[str, Any], int]:
    prompt = prompt.strip()
    if not prompt:
        raise ValueError("请输入 prompt")
    if not TELA_EXE.exists():
        raise FileNotFoundError(f"找不到 tela 可执行文件: {TELA_EXE}")
    if not MODELS_DIR.exists():
        raise FileNotFoundError(f"找不到模型目录: {MODELS_DIR}")

    job_id = time.strftime("%Y%m%d_%H%M%S") + "_" + uuid.uuid4().hex[:8]
    ref_files = save_ref_images(job_id, raw_refs)
    job: dict[str, Any] = {
        "id": job_id,
        "prompt": prompt,
        "size": size,
        "frames": frames,
        "seed": seed,
        "audio": audio,
        "ref_files": ref_files,
        "ref_count": len(ref_files),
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
    ref_args: list[str] = []
    for rf in ref_files:
        ref_path = REFS / rf
        if ref_path.exists():
            ref_args.extend(["--ref", f"{ref_path}:0.35mp"])

    effective_prompt = prompt
    if ref_args and "<Picture 1>" not in effective_prompt:
        pic_tags = ", ".join(f"<Picture {i}>" for i in range(1, len(ref_files) + 1))
        effective_prompt = (
            f"{effective_prompt}\n\n"
            f"Keep the person's exact face, facial features, hair, and identity from {pic_tags}."
        )

    try:
        prompt_path.write_text(effective_prompt, encoding="utf-8")
        cmd = [
            str(TELA_EXE),
            "render",
            "--models",
            str(MODELS_DIR),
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
            "--lora",
            "none",
            "--lora",
            LORA,
            "--sampler",
            "lcm",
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
                ["--window-frames", "90", "--window-overlap", "22", "--window-blend", "auto"]
                if frames > 141
                else []
            ),
            "--prompt",
            f"@{prompt_path}",
            "-o",
            str(raw_out_path),
        ]
        update_progress(job_id, 2, "启动渲染引擎")
        returncode = -1
        with log_path.open("w", encoding="utf-8", errors="replace") as log:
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
            for line in proc.stdout:
                log.write(line)
                log.flush()
                parse_tela_line(job_id, line, has_crop)
            returncode = proc.wait()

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
            job, pos = enqueue_job(prompt, size, frames, seed, audio, body.get("refs"))
            send_json(self, 200, {"ok": True, "job": job, "queue_position": pos})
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
