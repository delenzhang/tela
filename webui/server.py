#!/usr/bin/env python3
"""Local tela prompt studio: prompt in, video out, history on page."""

from __future__ import annotations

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
HISTORY_FILE = DATA / "history.json"

TELA_EXE = Path(os.environ.get("TELA_EXE", REPO / "dist" / "tela" / "bin" / "tela.exe"))
MODELS_DIR = Path(os.environ.get("TELA_MODELS", REPO / "models"))
HOST = os.environ.get("TELA_WEBUI_HOST", "0.0.0.0")
PORT = int(os.environ.get("TELA_WEBUI_PORT", "7860"))
DEFAULT_SIZE = os.environ.get("TELA_WEBUI_SIZE", "768x448")
DEFAULT_FRAMES = int(os.environ.get("TELA_WEBUI_FRAMES", "73"))
VRAM_BUDGET = os.environ.get("TELA_WEBUI_VRAM", "8gb")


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

CHECKPOINT = "minimax-h3-ref2va-int4.safetensors"
LORA = "pika_h3_flex_ref2va_v1_bf16.safetensors:1.0:branch"

lock = threading.Lock()
state: dict[str, Any] = {
    "busy": False,
    "current": None,
    "history": [],
}


def ensure_dirs() -> None:
    OUTPUTS.mkdir(parents=True, exist_ok=True)
    DATA.mkdir(parents=True, exist_ok=True)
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
    with lock:
        return {
            "busy": state["busy"],
            "current": state["current"],
            "history": list(state["history"]),
            "defaults": {
                "size": DEFAULT_SIZE,
                "frames": DEFAULT_FRAMES,
                "seed": -1,
                "audio": "none",
            },
            "gpu_hint": f"vram-budget={VRAM_BUDGET}",
        }


def start_job(prompt: str, size: str, frames: int, seed: int, audio: str) -> dict[str, Any]:
    prompt = prompt.strip()
    if not prompt:
        raise ValueError("请输入 prompt")
    if not TELA_EXE.exists():
        raise FileNotFoundError(f"找不到 tela 可执行文件: {TELA_EXE}")
    if not MODELS_DIR.exists():
        raise FileNotFoundError(f"找不到模型目录: {MODELS_DIR}")

    with lock:
        if state["busy"]:
            raise RuntimeError("当前正在生成，请稍后再试")
        job_id = time.strftime("%Y%m%d_%H%M%S") + "_" + uuid.uuid4().hex[:8]
        job = {
            "id": job_id,
            "prompt": prompt,
            "size": size,
            "frames": frames,
            "seed": seed,
            "audio": audio,
            "status": "running",
            "created_at": int(time.time()),
            "started_at": int(time.time()),
            "finished_at": None,
            "elapsed_s": None,
            "error": None,
            "video_url": None,
            "filename": None,
        }
        state["busy"] = True
        state["current"] = job
        # Optimistic history entry while running.
        state["history"] = [job, *[h for h in state["history"] if h.get("id") != job_id]]
        save_history(state["history"])

    thread = threading.Thread(
        target=run_job,
        args=(job_id, prompt, size, frames, seed, audio),
        daemon=True,
    )
    thread.start()
    return job


def align_up_32(value: int) -> int:
    return ((value + 31) // 32) * 32


def run_job(job_id: str, prompt: str, size: str, frames: int, seed: int, audio: str) -> None:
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
    try:
        prompt_path.write_text(prompt, encoding="utf-8")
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
        with log_path.open("w", encoding="utf-8", errors="replace") as log:
            log.write("CMD: " + " ".join(cmd) + "\n\n")
            log.flush()
            proc = subprocess.run(
                cmd,
                stdout=log,
                stderr=subprocess.STDOUT,
                cwd=str(REPO),
                check=False,
            )
            if proc.returncode == 0 and raw_out_path.exists() and target_wh is not None:
                tw, th = target_wh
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
                proc = subprocess.run(
                    ff_cmd,
                    stdout=log,
                    stderr=subprocess.STDOUT,
                    cwd=str(REPO),
                    check=False,
                )
        elapsed = round(time.time() - started, 2)
        if proc.returncode != 0 or not out_path.exists():
            err = f"生成失败 (exit={proc.returncode})"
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
        if not current or current.get("id") != job_id:
            # Update history entry if present.
            for item in state["history"]:
                if item.get("id") == job_id:
                    item["status"] = "done" if ok else "error"
                    item["finished_at"] = int(time.time())
                    item["elapsed_s"] = elapsed
                    item["error"] = error
                    item["filename"] = filename
                    item["video_url"] = video_url
                    break
        else:
            current["status"] = "done" if ok else "error"
            current["finished_at"] = int(time.time())
            current["elapsed_s"] = elapsed
            current["error"] = error
            current["filename"] = filename
            current["video_url"] = video_url
            # Replace the optimistic entry.
            state["history"] = [current, *[h for h in state["history"] if h.get("id") != job_id]]
            state["current"] = None
        state["busy"] = False
        save_history(state["history"])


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
            except (BrokenPipeError, ConnectionResetError):
                pass
            return
        if path in ("/", "/index.html"):
            self.path = "/index.html"
        return SimpleHTTPRequestHandler.do_GET(self)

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
            job = start_job(prompt, size, frames, seed, audio)
            send_json(self, 200, {"ok": True, "job": job})
        except Exception as exc:  # noqa: BLE001
            send_json(self, 400, {"ok": False, "error": str(exc)})

    def do_DELETE(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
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
        # Recover any orphaned "running" entries after crash/restart.
        changed = False
        for item in state["history"]:
            if item.get("status") == "running":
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
