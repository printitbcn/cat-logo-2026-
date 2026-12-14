#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the web-only catalog copy (live pages, web MP4s, ficha CTA → Contacto)."""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent
DST = SRC.parent / "ENTREGAS" / "WEB"
VERCEL_DIST_SKIP = {
    ".git",
    ".vercel",
    ".cursor",
    "dist",
    "node_modules",
    ".venv-optimize",
    "revisar",
    "media revision",
    "_video-originals",
}

SKIP_HTML = {
    "projects.html",
}

EXTRA_VIDEO_MAP = {
    "media/aplicaciones/luminarias/printit-luminarias-on-off-tecnico.mov": (
        "media/web/aplicaciones/luminarias/printit-luminarias-on-off-tecnico-s12.mp4"
    ),
    "media/aplicaciones/luminarias/printit-luminarias-dynamic-rgbw-accion.mov": (
        "media/web/aplicaciones/luminarias/printit-luminarias-dynamic-rgbw-accion.mp4"
    ),
    "media/aplicaciones/vestimos/VOILE TECNICO print it.mov": (
        "media/web/aplicaciones/vestimos/printit-viste-voile-tecnico.mp4"
    ),
    "media/aplicaciones/lightbox/rigidos presentación corregido print it .mov": (
        "media/web/aplicaciones/rigidos/printit-rigidos-presentacion.mp4"
    ),
    "media/aplicaciones/luminarias/TUNABLE WHITE TECHNICAL VIDEO.mov": (
        "media/web/aplicaciones/luminarias/printit-luminarias-tunable-white-dedo.mp4"
    ),
    "media/aplicaciones/aereos/tecnico-cubos.mov": (
        "media/web/aplicaciones/aereos/printit-aereos-cubos-placements.mp4"
    ),
}

CTA_JS = r'''
function isSheetDownloadCta(el) {
  if (!el || el.tagName !== 'A') return false;
  if (el.classList.contains('sheet-download-cta')) return true;
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  return /descargar\s+ficha\s+t[eé]cnica/i.test(text);
}

function sheetDownloadContactHref() {
  if (typeof isDedicatedProductPageUrl === 'function' && isDedicatedProductPageUrl()) {
    try {
      return new URL('index.html#contact', window.location.href).href;
    } catch (_) {
      return 'index.html#contact';
    }
  }
  return '#contact';
}

function initSheetDownloadToContact() {
  const href = sheetDownloadContactHref();
  document.querySelectorAll('a.sheet-download-cta').forEach((link) => {
    link.removeAttribute('download');
    link.removeAttribute('target');
    link.setAttribute('href', href);
    link.setAttribute('rel', 'noopener noreferrer');
  });
  document.addEventListener('click', (event) => {
    const link = event.target && event.target.closest ? event.target.closest('a') : null;
    if (!isSheetDownloadCta(link)) return;
    if (typeof isDedicatedProductPageUrl === 'function' && isDedicatedProductPageUrl()) {
      return;
    }
    event.preventDefault();
    if (typeof showPage === 'function') showPage('contact', event);
  }, true);
}

'''

README = """# Catálogo Web — Print It

Copia de entrega web del catálogo comercial: **solo páginas live**, vídeos en MP4 de `media/web`, sin másteres `.mov`.

## Abrir en local

```bash
cd "ENTREGAS/WEB"   # o la carpeta «CATALOGO WEB» (enlace a la misma)
./scripts/serve-lan.sh
```

Abre `http://127.0.0.1:8080/` (o la IP LAN que imprima el script). Usa **http**, no https.

En Brochure 2026, `CATALOGO WEB` es un enlace a `ENTREGAS/WEB`. Fuente de verdad: `PRINT-IT-PROP-CATALOGO` → sync con este script.

## Qué incluye

- Inicio, Aplicaciones, Contacto (`index.html`)
- Todas las fichas de producto enlazadas en el catálogo live
- Galerías, textos técnicos e información de cada página
- Vídeos de entrega 1080p (H.264 MP4)

## Ficha técnica

Cualquier botón **Descargar ficha técnica** abre **Contacto** (no descarga el PDF).

## No incluido (a propósito)

- Páginas que no están live (`projects.html`, stubs de revisión)
- Másteres `.mov` 4K
- Material de `revisar/` y auditoría interna
"""


def run(cmd: list[str], **kwargs) -> None:
    print("+", " ".join(cmd))
    subprocess.run(cmd, check=True, **kwargs)


def copy_tree_filtered(src: Path, dst: Path, ignore_suffixes: set[str]) -> None:
    dst.mkdir(parents=True, exist_ok=True)
    for root, dirs, files in os.walk(src):
        rel = Path(root).relative_to(src)
        dirs[:] = [d for d in dirs if d not in {".git", ".DS_Store"}]
        target_dir = dst / rel
        target_dir.mkdir(parents=True, exist_ok=True)
        for name in files:
            if name == ".DS_Store":
                continue
            suffix = Path(name).suffix.lower()
            if suffix in ignore_suffixes:
                continue
            s = Path(root) / name
            d = target_dir / name
            d.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(s, d)


def live_html_files() -> list[Path]:
    files = [SRC / "index.html"]
    files.extend(sorted(SRC.glob("product-*.html")))
    return [p for p in files if p.is_file() and p.name not in SKIP_HTML]


def rewrite_cta_open_tag(tag: str, href: str) -> str:
    attrs = tag[2:-1]  # strip <a ...>
    attrs = re.sub(r'\s+href="[^"]*"', "", attrs, flags=re.I)
    attrs = re.sub(r"\s+href='[^']*'", "", attrs, flags=re.I)
    attrs = re.sub(r"\s+download(=(?:\"[^\"]*\"|'[^']*'))?", "", attrs, flags=re.I)
    attrs = re.sub(r'\s+target="[^"]*"', "", attrs, flags=re.I)
    if "rel=" not in attrs.lower():
        attrs += ' rel="noopener noreferrer"'
    return f'<a href="{href}"{attrs}>'


def rewrite_mov_to_web(text: str, video_map: dict[str, str]) -> str:
    # Longest keys first so overlapping names replace once.
    for src, dst in sorted(video_map.items(), key=lambda kv: len(kv[0]), reverse=True):
        if src == dst:
            continue
        text = text.replace(src, dst)
        text = text.replace(src.replace(" ", "%20"), dst.replace(" ", "%20"))
    text = text.replace('type="video/quicktime"', 'type="video/mp4"')
    return text


def patch_html(text: str, filename: str, video_map: dict[str, str]) -> str:
    href = "#contact" if filename == "index.html" else "index.html#contact"

    def repl_tag(match: re.Match[str]) -> str:
        return rewrite_cta_open_tag(match.group(0), href)

    text = re.sub(
        r'<a\b[^>]*class="[^"]*sheet-download-cta[^"]*"[^>]*>',
        repl_tag,
        text,
        flags=re.I,
    )
    # Any leftover download= on those buttons
    text = re.sub(
        r'(<a\b[^>]*sheet-download-cta[^>]*)\sdownload(?:=(?:"[^"]*"|\'[^\']*\'))?',
        r"\1",
        text,
        flags=re.I,
    )
    text = re.sub(r'app\.js\?v=[^"\s]+', 'app.js?v=20261211webwelcomeToPrintIt', text)
    return rewrite_mov_to_web(text, video_map)


def load_video_map(app_text: str) -> dict[str, str]:
    block = app_text.split("const PRINTIT_DELIVERY_VIDEO = {", 1)[1].split("};", 1)[0]
    video_map = dict(re.findall(r"'([^']+)': '([^']+)'", block))
    video_map.update(EXTRA_VIDEO_MAP)
    return video_map


def patch_app_js(text: str) -> str:
    extra_lines = [f"  {src!r}: {dst!r}," for src, dst in EXTRA_VIDEO_MAP.items() if src not in text]
    if extra_lines:
        start = text.find("const PRINTIT_DELIVERY_VIDEO = {")
        if start < 0:
            raise SystemExit("PRINTIT_DELIVERY_VIDEO block not found in app.js")
        end = text.find("};", start)
        text = text[:end] + "\n".join(extra_lines) + "\n" + text[end:]

    if "function initSheetDownloadToContact(" not in text:
        fn_needle = "function initProductSheetDownloadCtaRow(scope = document) {"
        if fn_needle not in text:
            raise SystemExit("initProductSheetDownloadCtaRow not found in app.js")
        text = text.replace(fn_needle, CTA_JS + fn_needle, 1)
    if "initSheetDownloadToContact();" not in text:
        call_needle = "  initProductSheetDownloadCtaRow();\n"
        if call_needle not in text:
            raise SystemExit("initProductSheetDownloadCtaRow() call not found")
        text = text.replace(
            call_needle,
            "  initProductSheetDownloadCtaRow();\n  initSheetDownloadToContact();\n",
            1,
        )
    return text


SHARED = (
    "styles.css",
    "components/home/home.js",
    "components/home/home.css",
    "scripts/dual-video-focus.js",
    "scripts/serve-lan.sh",
    "scripts/serve-dev.py",
    "sitemap/index.html",
    "sitemap/sitemap.xml",
    ".env.example",
    "vercel.json",
    ".vercelignore",
    "package.json",
)


def write_live_html(video_map: dict[str, str], only: list[Path] | None = None) -> None:
    files = only if only is not None else live_html_files()
    for src in files:
        dest = DST / src.name
        dest.write_text(
            patch_html(src.read_text(encoding="utf-8"), src.name, video_map),
            encoding="utf-8",
        )


def copy_shared() -> None:
    for rel in SHARED:
        s = SRC / rel
        if not s.is_file():
            continue
        d = DST / rel
        d.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(s, d)
    serve = DST / "scripts/serve-lan.sh"
    if serve.is_file():
        os.chmod(serve, 0o755)


def sync_media() -> None:
    print("Syncing media (no .mov masters)…")
    if shutil.which("rsync"):
        run(
            [
                "rsync",
                "-a",
                "--exclude",
                "*.mov",
                "--exclude",
                "*.MOV",
                "--exclude",
                ".DS_Store",
                str(SRC / "media") + "/",
                str(DST / "media") + "/",
            ]
        )
    else:
        copy_tree_filtered(SRC / "media", DST / "media", {".mov"})
    if (SRC / "miniaturas").is_dir():
        if shutil.which("rsync"):
            run(
                [
                    "rsync",
                    "-a",
                    "--exclude",
                    ".DS_Store",
                    "--exclude",
                    "*.zip",
                    str(SRC / "miniaturas") + "/",
                    str(DST / "miniaturas") + "/",
                ]
            )
        else:
            copy_tree_filtered(SRC / "miniaturas", DST / "miniaturas", {".zip"})


def sync_catalog() -> None:
    DST.mkdir(parents=True, exist_ok=True)
    src_app = (SRC / "app.js").read_text(encoding="utf-8")
    video_map = load_video_map(src_app)
    write_live_html(video_map)
    copy_shared()
    (DST / "app.js").write_text(patch_app_js(src_app), encoding="utf-8")
    if not (DST / "README.md").is_file():
        (DST / "README.md").write_text(README, encoding="utf-8")
    sync_media()
    print("Synced to", DST)


def apply_vercel_web_cta() -> None:
    """Patch live HTML/JS in the Vercel build workspace so ficha CTAs open Contacto.

    Does not change GitHub source. Local/LAN catalog keeps PDF download.
    """
    if os.environ.get("VERCEL") != "1":
        raise SystemExit(
            "--vercel-web-cta only runs on Vercel. The working catalog keeps PDF fichas."
        )
    src_app = (SRC / "app.js").read_text(encoding="utf-8")
    video_map = load_video_map(src_app)
    for src in live_html_files():
        src.write_text(
            patch_html(src.read_text(encoding="utf-8"), src.name, video_map),
            encoding="utf-8",
        )
    (SRC / "app.js").write_text(patch_app_js(src_app), encoding="utf-8")
    print("Vercel build: ficha técnica CTAs now open Contacto")
    emit_vercel_dist()


def emit_vercel_dist() -> None:
    """Copy the patched catalogue into dist/ so Vercel has a real output directory."""
    dist = SRC / "dist"
    if dist.exists():
        shutil.rmtree(dist)
    dist.mkdir()
    for item in SRC.iterdir():
        if item.name in VERCEL_DIST_SKIP or item.name in SKIP_HTML:
            continue
        dest = dist / item.name
        if item.is_dir():
            shutil.copytree(
                item,
                dest,
                ignore=shutil.ignore_patterns(
                ".DS_Store",
                "*.mov",
                "*.MOV",
                "__pycache__",
                "*offline*",
                "serve-offline.*",
            ),
            )
        elif item.is_file() and item.name != ".DS_Store":
            shutil.copy2(item, dest)
    print("Wrote Vercel dist at", dist)


def full_build() -> None:
    if DST.exists():
        print("Removing previous CATALOGO WEB…")
        shutil.rmtree(DST)
    DST.mkdir(parents=True, exist_ok=True)
    src_app = (SRC / "app.js").read_text(encoding="utf-8")
    video_map = load_video_map(src_app)
    print(f"Live HTML: {len(live_html_files())} files")
    write_live_html(video_map)
    copy_shared()
    (DST / "app.js").write_text(patch_app_js(src_app), encoding="utf-8")
    (DST / "README.md").write_text(README, encoding="utf-8")
    if (SRC / "miniaturas").is_dir() and not (DST / "miniaturas").exists():
        shutil.copytree(
            SRC / "miniaturas",
            DST / "miniaturas",
            ignore=shutil.ignore_patterns(".DS_Store", "*.zip"),
        )
    sync_media()


def main() -> int:
    import argparse

    parser = argparse.ArgumentParser(description="Build or sync CATALOGO WEB")
    parser.add_argument(
        "--sync",
        action="store_true",
        help="Update CATALOGO WEB in place (do not delete the folder)",
    )
    parser.add_argument(
        "--rebuild",
        action="store_true",
        help="Delete CATALOGO WEB and copy everything again",
    )
    parser.add_argument(
        "--vercel-web-cta",
        action="store_true",
        help="In-place ficha CTA → Contacto (Vercel build only; requires VERCEL=1)",
    )
    args = parser.parse_args()
    print(f"SRC: {SRC}")
    print(f"DST: {DST}")
    if args.vercel_web_cta:
        apply_vercel_web_cta()
        return 0
    if args.rebuild or not DST.exists():
        full_build()
    else:
        sync_catalog()
    print("Done.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
