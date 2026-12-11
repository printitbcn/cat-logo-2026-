#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local presentation server: Range requests for video, gzip for text, no network."""
from __future__ import annotations

import gzip
import io
import os
import re
import socket
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import BinaryIO

_GZIP_EXT = {".html", ".htm", ".css", ".js", ".mjs", ".json", ".svg", ".xml", ".txt", ".md"}
_RANGE_RE = re.compile(r"bytes=(\d*)-(\d*)")
_SECURITY_HEADERS = (
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "no-referrer"),
    ("X-Frame-Options", "SAMEORIGIN"),
    (
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    ),
    (
        "Content-Security-Policy",
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline'; "
        "style-src 'self' 'unsafe-inline'; "
        "font-src 'self' data:; "
        "img-src 'self' data: blob:; "
        "media-src 'self' blob:; "
        "connect-src 'self'; "
        "frame-ancestors 'self'",
    ),
    ("Cache-Control", "public, max-age=0"),
)

ROOT = Path(__file__).resolve().parent.parent
HOST = os.environ.get("PRINTIT_OFFLINE_HOST", "127.0.0.1")
PORT = int(os.environ.get("PRINTIT_OFFLINE_PORT", "8765"))


def _is_rangeable(path: str, ctype: str) -> bool:
    ext = os.path.splitext(path)[1].lower()
    if ext in {".mp4", ".webm", ".mov", ".m4v", ".mp3", ".wav", ".ogg"}:
        return True
    return ctype.startswith("video/") or ctype.startswith("audio/")


class OfflineHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs) -> None:
        self._range: tuple[int, int] | None = None
        self._rangeable_response = False
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def send_head(self) -> BinaryIO | None:  # type: ignore[override]
        self._range = None
        self._rangeable_response = False
        path = self.translate_path(self.path.split("?", 1)[0])
        if os.path.isdir(path):
            for index in ("index.html", "index.htm"):
                candidate = os.path.join(path, index)
                if os.path.isfile(candidate):
                    path = candidate
                    break
            else:
                return super().send_head()

        try:
            file_size = os.path.getsize(path)
        except OSError:
            return super().send_head()

        ctype = self.guess_type(path)
        rangeable = _is_rangeable(path, ctype)
        self._rangeable_response = rangeable
        range_hdr = self.headers.get("Range") if rangeable else None
        if not range_hdr:
            ext = os.path.splitext(path)[1].lower()
            accept_enc = self.headers.get("Accept-Encoding", "")
            if (
                "gzip" in accept_enc
                and ext in _GZIP_EXT
                and 256 < file_size < 2_000_000
            ):
                try:
                    raw = Path(path).read_bytes()
                except OSError:
                    return super().send_head()
                payload = gzip.compress(raw, compresslevel=5)
                self.send_response(200)
                self.send_header("Content-type", ctype)
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
                self.send_header("Content-Length", str(len(payload)))
                self.send_header("Last-Modified", self.date_time_string(os.stat(path).st_mtime))
                self.end_headers()
                return io.BytesIO(payload)
            return super().send_head()

        match = _RANGE_RE.fullmatch(range_hdr.strip())
        if not match:
            self.send_error(400, "Invalid Range")
            return None

        start_s, end_s = match.group(1), match.group(2)
        if start_s == "" and end_s == "":
            self.send_error(400, "Invalid Range")
            return None
        if start_s == "":
            length = int(end_s)
            if length <= 0:
                self.send_error(400, "Invalid Range")
                return None
            start = max(0, file_size - length)
            end = file_size - 1
        else:
            start = int(start_s)
            end = int(end_s) if end_s else file_size - 1

        if start >= file_size or start < 0 or end < start:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{file_size}")
            self.send_header("Accept-Ranges", "bytes")
            self._printit_accept_ranges_sent = True
            self.end_headers()
            return None

        end = min(end, file_size - 1)
        length = end - start + 1
        self._range = (start, end)
        try:
            f = open(path, "rb")  # noqa: SIM115
        except OSError:
            self.send_error(404, "File not found")
            return None
        try:
            self.send_response(206)
            self.send_header("Content-type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self._printit_accept_ranges_sent = True
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
            self.send_header("Content-Length", str(length))
            self.send_header("Last-Modified", self.date_time_string(os.stat(path).st_mtime))
            self.end_headers()
        except Exception:
            f.close()
            raise
        return f

    def end_headers(self) -> None:
        if (
            getattr(self, "_rangeable_response", False)
            and not getattr(self, "_printit_accept_ranges_sent", False)
        ):
            self.send_header("Accept-Ranges", "bytes")
            self._printit_accept_ranges_sent = True
        for name, value in _SECURITY_HEADERS:
            self.send_header(name, value)
        super().end_headers()
        self._printit_accept_ranges_sent = False

    def copyfile(self, source: BinaryIO, outputfile: BinaryIO) -> None:  # type: ignore[override]
        if self._range is None:
            super().copyfile(source, outputfile)
            return
        start, end = self._range
        source.seek(start)
        remaining = end - start + 1
        bufsize = 256 * 1024
        while remaining > 0:
            chunk = source.read(min(bufsize, remaining))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)


def pick_port(host: str, preferred: int) -> int:
    for port in [preferred, *range(preferred + 1, preferred + 21)]:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                sock.bind((host, port))
            except OSError:
                continue
            return port
    raise SystemExit(f"No hay puerto libre cerca de {preferred}.")


def main() -> int:
    os.chdir(ROOT)
    port = pick_port(HOST, PORT)
    httpd = ThreadingHTTPServer((HOST, port), OfflineHandler)
    pid_path = ROOT / ".offline-server.pid"
    url_path = ROOT / ".offline-server.url"
    url = f"http://127.0.0.1:{port}/"
    pid_path.write_text(str(os.getpid()), encoding="utf-8")
    url_path.write_text(url, encoding="utf-8")
    print("CATALOGO PRINT IT 2026 — OFFLINE")
    print(f"Carpeta: {ROOT}")
    print(f"URL:     {url}")
    print(f"PRINTIT_OFFLINE_URL={url}")
    print("Cierra esta ventana o pulsa Ctrl+C para detener el servidor.")
    print("")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
    finally:
        httpd.server_close()
        for extra in (pid_path, url_path):
            try:
                extra.unlink()
            except OSError:
                pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
