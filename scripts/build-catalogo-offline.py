#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate the portable offline presentation folder from the validated catalog.

Does not publish to GitHub or Vercel. Does not change the live LAN/PDF catalog.
Reuses scripts/build-catalogo-web.py so fichas match production (CTA → Contacto).
"""
from __future__ import annotations

import hashlib
import importlib.util
import os
import re
import shutil
import subprocess
import sys
import urllib.parse
from collections import defaultdict
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent
DST = SRC.parent / "CATALOGO PRINT IT 2026 - OFFLINE"
FONT_CACHE = SRC / ".offline-cache" / "fonts"
SKIP_MEDIA_SUFFIX = {".mov", ".pdf", ".zip", ".DS_Store"}
SKIP_REL_PREFIX = (
    "bodegones",
    "revisar/",
    "_video-originals/",
    "media/fichas/",
)
ATTR_RE = re.compile(
    r"""(?:src|href|poster|data|data-img|data-src|data-peek-src|srcset)\s*=\s*["']([^"']+)["']""",
    re.I,
)
CSS_URL_RE = re.compile(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", re.I)
JS_ASSET_RE = re.compile(r"""['"]((?:media|miniaturas|public|fonts|components)/[^'"]+)['"]""")
SHARED_OFFLINE = (
    "styles.css",
    "components/home/home.js",
    "components/home/home.css",
    "scripts/dual-video-focus.js",
    "scripts/serve-offline.py",
    "scripts/serve-offline.ps1",
    "scripts/offline-presentation.js",
)

LAUNCHER_COMMAND = r'''#!/bin/bash
# PRINT IT 2026 — doble clic en macOS.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(pwd)"
clear 2>/dev/null || true
echo "=============================================="
echo "  CATALOGO PRINT IT 2026 — OFFLINE"
echo "=============================================="
echo ""

if [[ -f ".offline-server.pid" ]]; then
  OLD_PID="$(cat .offline-server.pid 2>/dev/null || true)"
  if [[ -n "${OLD_PID}" ]] && kill -0 "${OLD_PID}" 2>/dev/null; then
    URL="$(cat .offline-server.url 2>/dev/null || echo "http://127.0.0.1:8765/")"
    echo "El servidor ya estaba en marcha."
    echo "Abriendo ${URL}"
    open "${URL}"
    exit 0
  fi
fi

PY=""
for cand in python3 python; do
  if command -v "${cand}" >/dev/null 2>&1; then
    PY="$(command -v "${cand}")"
    break
  fi
done
if [[ -z "${PY}" ]]; then
  echo "ERROR: no se encontró Python 3."
  echo "En este Mac, instala las herramientas de línea de comandos"
  echo "(xcode-select --install) o Python desde python.org, con Internet,"
  echo "ANTES de la presentación."
  echo ""
  read -r -p "Pulsa Enter para cerrar…"
  exit 1
fi

chmod +x "scripts/serve-offline.py" 2>/dev/null || true
echo "Arrancando servidor local…"
"${PY}" -u "scripts/serve-offline.py" &
SPID=$!
trap 'kill ${SPID} 2>/dev/null || true; wait ${SPID} 2>/dev/null || true' EXIT INT TERM

URL=""
for _ in $(seq 1 50); do
  if [[ -f ".offline-server.url" ]]; then
    URL="$(cat .offline-server.url)"
    if curl -fsS -o /dev/null --max-time 1 "${URL}" 2>/dev/null; then
      break
    fi
  fi
  if ! kill -0 "${SPID}" 2>/dev/null; then
    echo "ERROR: el servidor se detuvo al arrancar."
    echo "Comprueba que el puerto no esté bloqueado por otra aplicación."
    read -r -p "Pulsa Enter para cerrar…"
    exit 1
  fi
  sleep 0.2
done

if [[ -z "${URL}" ]]; then
  echo "ERROR: el servidor no respondió a tiempo."
  echo "Prueba a ejecutar CERRAR CATALOGO.command y vuelve a abrir este archivo."
  read -r -p "Pulsa Enter para cerrar…"
  exit 1
fi

echo "Servidor listo: ${URL}"
echo "Abriendo el navegador predeterminado…"
echo ""
echo "Para pantalla completa: F11 (Windows) o Control+Comando+F (Safari)"
echo "o la tecla F en el catálogo."
echo ""
echo "Para detener: cierra esta ventana, pulsa Control+C"
echo "o abre CERRAR CATALOGO.command"
echo ""
open "${URL}"
wait "${SPID}"
'''

LAUNCHER_BAT = r'''@echo off
setlocal EnableExtensions
cd /d "%~dp0"
chcp 65001 >nul
title CATALOGO PRINT IT 2026 — OFFLINE
echo ==============================================
echo   CATALOGO PRINT IT 2026 — OFFLINE
echo ==============================================
echo.

if exist ".offline-server.pid" (
  set /p OLD_PID=<.offline-server.pid
  if exist ".offline-server.url" (
    set /p URL=<.offline-server.url
    echo El servidor puede estar ya en marcha. Abriendo el catalogo…
    start "" "%URL%"
    goto KEEP
  )
)

set PY=
where py >nul 2>&1 && set PY=py
if not defined PY where python >nul 2>&1 && set PY=python
if not defined PY where python3 >nul 2>&1 && set PY=python3

if defined PY (
  echo Arrancando servidor Python…
  start "PRINT IT OFFLINE" /min %PY% -u scripts\serve-offline.py
) else (
  echo Python no esta instalado. Usando PowerShell…
  powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Minimized -File "scripts\serve-offline.ps1"
  if errorlevel 1 (
    echo.
    echo ERROR: hace falta Python 3 o PowerShell.
    echo Instala Python desde https://www.python.org/downloads/ ANTES de la presentacion.
    echo Marca "Add python.exe to PATH".
    pause
    exit /b 1
  )
)

set URL=
for /l %%i in (1,1,40) do (
  if exist ".offline-server.url" (
    set /p URL=<.offline-server.url
    goto HAVEURL
  )
  ping -n 2 127.0.0.1 >nul
)
echo ERROR: el servidor no respondio.
echo Ejecuta CERRAR CATALOGO.bat y vuelve a intentarlo.
pause
exit /b 1

:HAVEURL
echo Servidor listo: %URL%
echo Abriendo el navegador predeterminado…
start "" "%URL%"
echo.
echo Para detener: ejecuta CERRAR CATALOGO.bat o cierra la ventana del servidor.
echo.

:KEEP
echo Esta ventana se puede cerrar. El servidor sigue en segundo plano.
pause
'''

CERRAR_COMMAND = r'''#!/bin/bash
cd "$(dirname "$0")"
if [[ -f ".offline-server.pid" ]]; then
  PID="$(cat .offline-server.pid)"
  if kill -0 "${PID}" 2>/dev/null; then
    kill "${PID}" 2>/dev/null || true
    echo "Servidor detenido (PID ${PID})."
  else
    echo "El servidor ya no estaba en marcha."
  fi
  rm -f .offline-server.pid .offline-server.url
else
  echo "No hay servidor registrado. Nada que cerrar."
fi
sleep 1
'''

CERRAR_BAT = r'''@echo off
cd /d "%~dp0"
if exist ".offline-server.pid" (
  set /p PID=<.offline-server.pid
  taskkill /PID %PID% /F >nul 2>&1
  del /f /q .offline-server.pid .offline-server.url >nul 2>&1
  echo Servidor detenido.
) else (
  echo No hay servidor registrado.
)
pause
'''

ACTUALIZAR_COMMAND = r'''#!/bin/bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PARENT="$(cd "${HERE}/.." && pwd)"
SRC="${PARENT}/PRINT-IT-PROP-CATALOGO"
if [[ ! -f "${SRC}/scripts/build-catalogo-offline.py" ]]; then
  echo "No encuentro PRINT-IT-PROP-CATALOGO junto a esta carpeta."
  echo "Copia de nuevo el catálogo fuente o ejecuta desde el Mac de trabajo:"
  echo "  python3 scripts/build-catalogo-offline.py"
  read -r -p "Pulsa Enter para cerrar…"
  exit 1
fi
python3 "${SRC}/scripts/build-catalogo-offline.py"
echo ""
read -r -p "Actualización terminada. Pulsa Enter…"
'''

LEEME = """CATÁLOGO PRINT IT 2026 — VERSIÓN OFFLINE
========================================

Carpeta independiente para presentar el catálogo sin Internet,
sin Cursor, sin GitHub y sin Vercel.

CÓMO ABRIR
----------
macOS:   doble clic en  INICIAR CATALOGO.command
         (la primera vez: clic derecho → Abrir, si macOS lo bloquea)
Windows: doble clic en  INICIAR CATALOGO.bat

El lanzador arranca un servidor local, comprueba que responde
y abre el navegador predeterminado en http://127.0.0.1:8765/
(u otro puerto cercano si 8765 está ocupado).

CÓMO CERRAR
-----------
• Cierra la ventana negra/terminal del servidor, o
• macOS: doble clic en CERRAR CATALOGO.command
• Windows: doble clic en CERRAR CATALOGO.bat
• Atajo: Control+C en la terminal del servidor

PANTALLA COMPLETA
-----------------
• Safari: Control + Comando + F
• Chrome / Edge: F11 (o Fn+F11)
• En el catálogo, tecla F (no escribe en un campo)

REQUISITOS (instalar CON Internet, ANTES de la presentación)
------------------------------------------------------------
macOS: Python 3 (suele venir instalado; si falta: xcode-select --install)
Windows: Python 3 desde python.org con “Add python.exe to PATH”
         Si no hay Python, el .bat usa PowerShell (Windows 10/11).

No hace falta Node.js. No hace falta instalar nada el día de la presentación
si Python o PowerShell ya están listos.

QUÉ FUNCIONA SIN INTERNET
-------------------------
Inicio, aplicaciones, categorías, galerías, vídeos, pausa/reanudación,
animaciones, transiciones, navegación y ficha técnica → Contacto
(igual que en Vercel).

QUÉ NECESITA INTERNET (no se simula)
------------------------------------
• Enviar un correo (mailto)
• Llamar (tel) si el equipo no tiene telefonía
• Abrir Google Maps
• Abrir printitbcn.com
Sin conexión, la página de Contacto se ve igual. Un aviso discreto
explica que esa acción necesita red. No se finge ningún envío.

COPIAR A OTRO MAC, PC O USB
---------------------------
Copia ENTERA esta carpeta. No extraigas solo el HTML.
En APFS (Mac a Mac) puedes duplicar con el Finder.
En USB exFAT/NTFS los vídeos se copian enteros (no hay clonefile).
En el otro equipo: abre INICIAR CATALOGO.command o .bat.

ACTUALIZAR DESDE EL CATÁLOGO WEB
--------------------------------
En el Mac de trabajo, con el proyecto fuente:

  python3 scripts/build-catalogo-offline.py

o, si esta carpeta sigue al lado de PRINT-IT-PROP-CATALOGO:

  doble clic en ACTUALIZAR DESDE FUENTE.command

No subas esta carpeta a GitHub ni a Vercel.

POR QUÉ HAY COPIA DE VÍDEOS E IMÁGENES
--------------------------------------
La carpeta maestra «CATALOGO PRINT IT 2026» usa otros nombres de archivo.
Esta versión tiene que ser portable (USB / otro ordenador) y coincidir
con las rutas del catálogo web publicado. Por eso se copian aquí solo
los MP4 de entrega, miniaturas, imágenes y fuentes que el catálogo live
necesita. No se copian másteres .mov 4K ni PDFs de ficha.
"""


def load_web() -> object:
    path = SRC / "scripts" / "build-catalogo-web.py"
    spec = importlib.util.spec_from_file_location("build_catalogo_web", path)
    if spec is None or spec.loader is None:
        raise SystemExit(f"No se pudo cargar {path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def clone_or_copy(src: Path, dst: Path) -> str:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists():
        try:
            ss, ds = src.stat(), dst.stat()
            if ss.st_size == ds.st_size and int(ds.st_mtime) >= int(ss.st_mtime) - 1:
                return "skip"
        except OSError:
            pass
        dst.unlink()
    if sys.platform == "darwin":
        proc = subprocess.run(["cp", "-c", str(src), str(dst)], capture_output=True)
        if proc.returncode == 0 and dst.exists():
            return "clone"
    shutil.copy2(src, dst)
    return "copy"


def normalize_asset(raw: str, *, srcset: bool = False) -> str | None:
    raw = raw.strip()
    if not raw or raw.startswith(("http://", "https://", "mailto:", "tel:", "data:", "#", "javascript:")):
        return None
    if "${" in raw or "`" in raw:
        return None
    if srcset or re.search(r"\s+\d+(\.\d+)?x$", raw) or re.search(r"\s+\d+w$", raw) or "," in raw:
        raw = raw.split(",")[0].strip().split(" ")[0]
    raw = urllib.parse.unquote(raw.split("?", 1)[0].split("#", 1)[0])
    raw = raw.lstrip("./")
    if raw.startswith("/"):
        raw = raw[1:]
    if not raw or ".." in Path(raw).parts:
        return None
    if not re.match(r"^(media|miniaturas|public|fonts|components)/", raw):
        if not re.search(r"\.(mp4|webm|webp|png|jpe?g|svg|gif|woff2|css|js)$", raw, re.I):
            return None
    return raw


def collect_refs(text: str, kind: str) -> set[str]:
    found: set[str] = set()
    if kind == "html":
        for match in ATTR_RE.finditer(text):
            attr = match.group(0).split("=", 1)[0].strip().lower()
            item = normalize_asset(match.group(1), srcset=attr.endswith("srcset"))
            if item:
                found.add(item)
        found |= collect_refs(text, "css")
    elif kind == "css":
        for match in CSS_URL_RE.finditer(text):
            item = normalize_asset(match.group(1))
            if item:
                found.add(item)
    else:
        for match in JS_ASSET_RE.finditer(text):
            item = normalize_asset(match.group(1))
            if item:
                found.add(item)
    return found


def with_webp_png(rel: str) -> set[str]:
    out = {rel}
    path = Path(rel)
    suffix = path.suffix.lower()
    if suffix == ".webp":
        out.add(str(path.with_suffix(".png")))
        out.add(str(path.with_suffix(".jpg")))
    elif suffix in {".png", ".jpg", ".jpeg"}:
        out.add(str(path.with_suffix(".webp")))
    return out


def resolve_video(rel: str, video_map: dict[str, str]) -> str:
    decoded = urllib.parse.unquote(rel)
    mapped = video_map.get(decoded) or video_map.get(rel)
    if mapped:
        return mapped
    if decoded.lower().endswith(".mov"):
        web = "media/web/" + decoded.split("media/", 1)[-1]
        web = str(Path(web).with_suffix(".mp4"))
        if (SRC / web).is_file():
            return web
    return decoded


def patch_offline_app_js(text: str) -> str:
    text = text.replace(
        "http://127.0.0.1:8080/",
        "http://127.0.0.1:8765/",
    )
    new = (
        "const font = document.createElement('link');\n"
        "      font.rel = 'stylesheet';\n"
        "      font.href = 'fonts/montserrat.css';\n"
        "      font.dataset.printitFont = '1';\n"
        "      document.head.appendChild(font);"
    )
    patched, count = re.subn(
        r"const pre = document\.createElement\('link'\);\s*"
        r"pre\.rel = 'preconnect';\s*"
        r"pre\.href = 'https://fonts\.googleapis\.com';\s*"
        r"document\.head\.appendChild\(pre\);\s*"
        r"const pre2 = document\.createElement\('link'\);\s*"
        r"pre2\.rel = 'preconnect';\s*"
        r"pre2\.href = 'https://fonts\.gstatic\.com';\s*"
        r"pre2\.crossOrigin = 'anonymous';\s*"
        r"document\.head\.appendChild\(pre2\);\s*"
        r"const font = document\.createElement\('link'\);\s*"
        r"font\.rel = 'stylesheet';\s*"
        r"font\.href =\s*"
        r"'https://fonts\.googleapis\.com/css2\?family=Montserrat:[^']+';\s*"
        r"font\.dataset\.printitFont = '1';\s*"
        r"document\.head\.appendChild\(font\);",
        new,
        text,
        count=1,
    )
    if count != 1:
        raise SystemExit(f"Bloque de Google Fonts no encontrado en app.js (count={count})")
    if "fonts.googleapis.com" in patched or "fonts.gstatic.com" in patched:
        raise SystemExit("Google Fonts sigue presente tras el parche offline")
    return patched


def inject_offline_html(text: str) -> str:
    if "fonts/montserrat.css" not in text:
        text = text.replace("</head>", '    <link rel="stylesheet" href="fonts/montserrat.css">\n</head>', 1)
    if "offline-presentation.js" not in text:
        text = text.replace(
            "</body>",
            '    <script src="scripts/offline-presentation.js" defer></script>\n</body>',
            1,
        )
    return text


def ensure_fonts() -> None:
    css = FONT_CACHE / "montserrat.css"
    woffs = list(FONT_CACHE.glob("*.woff2"))
    if not css.is_file() or not woffs:
        raise SystemExit(
            "Faltan las fuentes en .offline-cache/fonts. "
            "Genera el paquete con Internet una vez para cachear Montserrat."
        )
    dest = DST / "fonts"
    dest.mkdir(parents=True, exist_ok=True)
    for item in FONT_CACHE.iterdir():
        if item.is_file():
            clone_or_copy(item, dest / item.name)


def write_launchers() -> None:
    files = {
        "INICIAR CATALOGO.command": LAUNCHER_COMMAND,
        "INICIAR CATALOGO.bat": LAUNCHER_BAT.replace("\n", "\r\n"),
        "CERRAR CATALOGO.command": CERRAR_COMMAND,
        "CERRAR CATALOGO.bat": CERRAR_BAT.replace("\n", "\r\n"),
        "ACTUALIZAR DESDE FUENTE.command": ACTUALIZAR_COMMAND,
        "LEEME.txt": LEEME,
    }
    for name, body in files.items():
        path = DST / name
        path.write_text(body, encoding="utf-8")
        if name.endswith(".command"):
            os.chmod(path, 0o755)
    os.chmod(DST / "scripts" / "serve-offline.py", 0o755)


def copy_shared() -> None:
    for rel in SHARED_OFFLINE:
        src = SRC / rel
        if not src.is_file():
            raise SystemExit(f"Falta {rel}")
        clone_or_copy(src, DST / rel)


def should_skip_rel(rel: str) -> bool:
    low = rel.lower()
    if any(low.startswith(p.lower()) for p in SKIP_REL_PREFIX):
        return True
    suffix = Path(rel).suffix.lower()
    if suffix in SKIP_MEDIA_SUFFIX:
        return True
    return False


def copy_assets(refs: set[str], video_map: dict[str, str]) -> tuple[list[str], list[str], dict[str, int]]:
    wanted: set[str] = set()
    for rel in refs:
        mapped = resolve_video(rel, video_map)
        for item in with_webp_png(mapped):
            if should_skip_rel(item) and not item.lower().endswith((".mp4", ".webm", ".webp", ".png", ".jpg", ".jpeg", ".svg", ".css", ".js", ".woff2")):
                continue
            if Path(item).suffix.lower() in {".mov", ".pdf", ".zip"}:
                continue
            wanted.add(item)
    mini = SRC / "miniaturas"
    if mini.is_dir():
        for path in mini.iterdir():
            if path.is_file() and path.suffix.lower() in {".webp", ".png"}:
                wanted.add(str(path.relative_to(SRC)))

    skip_overwrite = {
        "app.js",
        "styles.css",
        "index.html",
        *SHARED_OFFLINE,
    }
    copied: list[str] = []
    missing: list[str] = []
    stats = defaultdict(int)
    keep_files: set[Path] = set()
    for rel in sorted(wanted):
        if (
            rel in skip_overwrite
            or rel.startswith("product-")
            or rel.startswith("fonts/")
            or rel.startswith("scripts/")
        ):
            dest = DST / rel
            if dest.is_file():
                keep_files.add(dest.resolve())
            continue
        src = SRC / rel
        if not src.is_file():
            sibling_ok = False
            p = Path(rel)
            if p.suffix.lower() in {".png", ".jpg", ".jpeg"} and (SRC / p.with_suffix(".webp")).is_file():
                sibling_ok = True
            if p.suffix.lower() == ".webp" and (
                (SRC / p.with_suffix(".png")).is_file() or (SRC / p.with_suffix(".jpg")).is_file()
            ):
                sibling_ok = True
            if not sibling_ok and rel != "fonts/montserrat.css":
                missing.append(rel)
            continue
        kind = clone_or_copy(src, DST / rel)
        stats[kind] += 1
        copied.append(rel)
        keep_files.add((DST / rel).resolve())

    # prune leftover media that is no longer referenced
    for folder in ("media", "miniaturas", "public"):
        root = DST / folder
        if not root.is_dir():
            continue
        for path in root.rglob("*"):
            if not path.is_file():
                continue
            if path.resolve() not in keep_files:
                path.unlink()
                stats["pruned"] += 1
        for path in sorted(root.rglob("*"), reverse=True):
            if path.is_dir() and not any(path.iterdir()):
                path.rmdir()
    return copied, missing, stats


def write_inventory(copied: list[str], missing: list[str]) -> None:
    videos = [rel for rel in copied if rel.lower().endswith(".mp4")]
    lines = [
        "INVENTARIO — CATALOGO PRINT IT 2026 OFFLINE",
        f"Archivos copiados: {len(copied)}",
        f"Vídeos MP4: {len(videos)}",
        "",
        "VÍDEOS",
        "------",
    ]
    total_v = 0
    for rel in videos:
        size = (DST / rel).stat().st_size
        total_v += size
        lines.append(f"{size / (1024 * 1024):8.1f} MB  {rel}")
    lines.append("")
    lines.append(f"Peso vídeos: {total_v / (1024 * 1024):.1f} MB")
    lines.append("")
    lines.append("FALTANTES (referenciados y no encontrados)")
    lines.append("------------------------------------------")
    if missing:
        lines.extend(missing)
    else:
        lines.append("(ninguno)")
    (DST / "INVENTARIO-VIDEOS.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")

    hashes: dict[str, list[str]] = defaultdict(list)
    for rel in copied:
        path = DST / rel
        if path.suffix.lower() not in {".mp4", ".webp", ".png", ".jpg", ".jpeg"}:
            continue
        digest = hashlib.sha256(path.read_bytes()).hexdigest()[:16]
        hashes[digest].append(rel)
    dup_lines = ["DUPLICADOS POR CONTENIDO (mismo archivo, distinto nombre)", ""]
    found = False
    for digest, names in sorted(hashes.items()):
        if len(names) < 2:
            continue
        found = True
        dup_lines.append(digest)
        dup_lines.extend(f"  {n}" for n in names)
        dup_lines.append("")
    if not found:
        dup_lines.append("No hay duplicados de contenido entre imágenes/vídeos copiados.")
    (DST / "DUPLICADOS.txt").write_text("\n".join(dup_lines) + "\n", encoding="utf-8")


def folder_size(path: Path) -> int:
    return sum(p.stat().st_size for p in path.rglob("*") if p.is_file())


def build() -> int:
    web = load_web()
    web.DST = DST
    DST.mkdir(parents=True, exist_ok=True)
    src_app = (SRC / "app.js").read_text(encoding="utf-8")
    video_map = web.load_video_map(src_app)
    print("Live HTML + ficha CTA → Contacto (mismo criterio que Vercel)…")
    web.write_live_html(video_map)
    app_js = patch_offline_app_js(web.patch_app_js(src_app))
    (DST / "app.js").write_text(app_js, encoding="utf-8")
    copy_shared()
    ensure_fonts()
    refs: set[str] = set()
    for html in sorted(DST.glob("*.html")):
        text = inject_offline_html(html.read_text(encoding="utf-8"))
        html.write_text(text, encoding="utf-8")
        refs |= collect_refs(text, "html")
    kind_by_name = {
        "app.js": "js",
        "styles.css": "css",
        "home.js": "js",
        "home.css": "css",
        "dual-video-focus.js": "js",
    }
    for extra in (
        DST / "app.js",
        DST / "styles.css",
        DST / "components/home/home.js",
        DST / "components/home/home.css",
        DST / "scripts/dual-video-focus.js",
    ):
        if extra.is_file():
            refs |= collect_refs(extra.read_text(encoding="utf-8"), kind_by_name.get(extra.name, "js"))
    copied, missing, stats = copy_assets(refs, video_map)
    write_launchers()
    write_inventory(copied, [m for m in missing if not Path(m).suffix.lower() in {".mov", ".pdf"}])
    size = folder_size(DST)
    print(f"Destino: {DST}")
    print(f"Copiados: {stats}")
    print(f"Vídeos MP4: {sum(1 for c in copied if c.lower().endswith('.mp4'))}")
    print(f"Peso: {size / (1024 * 1024):.1f} MB")
    real_missing = [
        m
        for m in missing
        if Path(m).suffix.lower() not in {".mov", ".pdf", ".jpg"}
        and not m.lower().endswith((".png",))  # webp-only thumbs are fine
    ]
    # report png fallbacks that truly matter
    print(f"Referencias sin archivo: {len(missing)}")
    for item in missing[:30]:
        print("  missing", item)
    print("Done.")
    return 0


def main() -> int:
    print(f"SRC: {SRC}")
    print(f"DST: {DST}")
    return build()


if __name__ == "__main__":
    sys.exit(main())
