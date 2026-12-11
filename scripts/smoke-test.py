#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Smoke test: pages, WCAG landmarks, video policy, security headers, sitemap."""
from __future__ import annotations

import argparse
import http.client
import os
import re
import sys
from urllib.parse import unquote, urlparse
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = os.environ.get("PRINTIT_SMOKE_BASE", "http://127.0.0.1:8080").rstrip("/")
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}

SKIP_HTML = {"product-banners-y-circulares.html"}
REQUIRED_HEADERS = (
    "X-Content-Type-Options",
    "Referrer-Policy",
    "X-Frame-Options",
    "Content-Security-Policy",
    "Permissions-Policy",
)


def fail(msg: str, errors: list[str]) -> None:
    errors.append(msg)


def html_files() -> list[Path]:
    files = sorted(ROOT.glob("*.html")) + sorted((ROOT / "sitemap").glob("*.html"))
    return [p for p in files if p.is_file()]


def ids_in(text: str) -> list[str]:
    return re.findall(r'\bid="([^"]+)"', text)


class FichaButtons(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[dict[str, str | None]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = dict(attrs)
        if tag == "a" and "sheet-download-cta" in (attr.get("class") or "").split():
            self.links.append(attr)


def check_fichas(rel: str, text: str, web: bool, errors: list[str]) -> None:
    parser = FichaButtons()
    parser.feed(text)
    if rel == "index.html" and not parser.links:
        fail(f"{rel}: missing embedded ficha button", errors)
    for link in parser.links:
        href = link.get("href") or ""
        if web:
            expected = "#contact" if rel == "index.html" else "index.html#contact"
            if href != expected or "download" in link:
                fail(f"{rel}: web ficha must open {expected}, not download ({href})", errors)
        elif "download" not in link or not href.startswith("media/fichas/") or not href.endswith(".pdf"):
            fail(f"{rel}: working ficha must download a local PDF ({href})", errors)


def check_static_page(
    path: Path, errors: list[str], video_map: dict[str, str], web: bool
) -> None:
    rel = str(path.relative_to(ROOT))
    text = path.read_text(encoding="utf-8")
    if path.name in SKIP_HTML:
        if "product-circulares-con-luz.html" not in text:
            fail(f"{rel}: redirect stub missing target", errors)
        return
    if 'lang="es"' not in text[:400].lower() and "lang='es'" not in text[:400].lower():
        fail(f"{rel}: missing lang=es", errors)
    if "skip-link" not in text:
        fail(f"{rel}: missing skip-link", errors)
    if path.name not in {"projects.html", "index.html"} and path.parent.name != "sitemap":
        if 'role="main"' not in text and "<main" not in text.lower():
            fail(f"{rel}: missing main landmark", errors)
        if not re.search(r"<h1\b", text, re.I):
            fail(f"{rel}: missing h1", errors)
    if path.name == "index.html" and not re.search(r"<h1\b", text, re.I):
        fail(f"{rel}: missing h1", errors)
    check_fichas(rel, text, web, errors)
    if 'id="prev-btn"' in text and "Vista anterior" not in text:
        fail(f"{rel}: prev-btn missing accessible name", errors)
    if 'id="next-btn"' in text and "Vista siguiente" not in text:
        fail(f"{rel}: next-btn missing accessible name", errors)
    if path.name.endswith(".html") and path.name.startswith("product-") or path.name == "index.html":
        if 'src="app.js' in text and "defer" not in text:
            fail(f"{rel}: app.js is not deferred", errors)
    dups = [i for i, c in Counter(ids_in(text)).items() if c > 1]
    if dups:
        fail(f"{rel}: duplicate ids {dups}", errors)
    for m in re.finditer(r"<video\b([^>]*)>", text, re.I):
        attrs = m.group(1)
        if 'preload="auto"' in attrs:
            fail(f"{rel}: video still preload=auto", errors)
    # broken local refs
    for url in re.findall(r'(?:href|src)="([^"]+)"', text):
        if not url or url.startswith(("http://", "https://", "mailto:", "tel:", "#", "javascript:", "data:")):
            continue
        local = unquote(url.split("?")[0].split("#")[0])
        if not local:
            continue
        target = (path.parent / local).resolve()
        try:
            target.relative_to(ROOT.resolve())
        except ValueError:
            continue
        if not target.exists():
            # The working catalog can reference optional MOV masters that app.js
            # replaces with committed delivery media; the web export must ship
            # the rewritten paths directly.
            mapped = video_map.get(local) if not web else None
            if mapped and (ROOT / mapped).is_file():
                continue
            fail(f"{rel}: missing file {url}", errors)


def check_app_js(errors: list[str]) -> None:
    js = (ROOT / "app.js").read_text(encoding="utf-8")
    if "function applyFastVideoPolicy" not in js:
        fail("app.js: applyFastVideoPolicy missing", errors)
    if "initPrintitA11y" not in js:
        fail("app.js: initPrintitA11y missing", errors)
    if "is-catalogue-page" not in js:
        fail("app.js: is-catalogue-page missing", errors)
    if "printitDissolveTwin" in js:
        fail("app.js: organic loop twins should be removed", errors)


def check_css(errors: list[str]) -> None:
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    if ".skip-link" not in css:
        fail("styles.css: .skip-link missing", errors)
    if "body.is-catalogue-page" not in css:
        fail("styles.css: Safari class fallback body.is-catalogue-page missing", errors)
    if "--app-vh" not in css:
        fail("styles.css: --app-vh missing", errors)


def check_sitemap(errors: list[str]) -> None:
    xml_path = ROOT / "sitemap" / "sitemap.xml"
    try:
        tree = ET.parse(xml_path)
    except ET.ParseError as exc:
        fail(f"sitemap.xml is not well-formed: {exc}", errors)
        return
    locs = [el.text or "" for el in tree.findall(".//sm:loc", NS)]
    if not locs:
        locs = [el.text or "" for el in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    products = {p.name for p in ROOT.glob("product-*.html")}
    xml_products = {u.rstrip("/").split("/")[-1] for u in locs if "product-" in u}
    missing = sorted(products - xml_products)
    if missing:
        fail(f"sitemap.xml missing {missing}", errors)


def http_get(url: str, headers: dict[str, str] | None = None) -> tuple[int, dict[str, str], bytes]:
    parsed = urlparse(url)
    conn = http.client.HTTPConnection(parsed.hostname or "127.0.0.1", parsed.port or 80, timeout=8)
    path = parsed.path or "/"
    if parsed.query:
        path += "?" + parsed.query
    try:
        conn.request("GET", path, headers=headers or {})
        resp = conn.getresponse()
        raw = resp.read()
        hdrs = {k: v for k, v in resp.getheaders()}
        return resp.status, hdrs, raw
    except OSError as exc:
        return 0, {}, str(exc).encode()
    finally:
        conn.close()


def check_http(errors: list[str], clean_urls: bool) -> None:
    status, headers, _ = http_get(f"{BASE}/", headers={"Accept-Encoding": "gzip"})
    if status != 200:
        fail(f"GET / -> {status} (is ./scripts/serve-lan.sh running?)", errors)
        return
    lower = {k.lower(): v for k, v in headers.items()}
    for name in REQUIRED_HEADERS:
        if name.lower() not in lower:
            fail(f"GET / missing header {name}", errors)
    if "gzip" not in lower.get("content-encoding", "").lower():
        fail("GET / missing Content-Encoding: gzip", errors)

    st_plain, _, body_plain = http_get(f"{BASE}/", headers={"Accept-Encoding": "identity"})
    if st_plain != 200 or b"skip-link" not in body_plain:
        fail("GET / (identity) body missing skip-link", errors)

    st2, hd2, _ = http_get(f"{BASE}/styles.css", headers={"Accept-Encoding": "gzip"})
    if st2 != 200:
        fail(f"GET /styles.css -> {st2}", errors)
    elif "gzip" not in {k.lower(): v for k, v in hd2.items()}.get("content-encoding", "").lower():
        fail("GET /styles.css missing gzip", errors)

    for page in sorted(ROOT.glob("product-*.html")):
        route = page.stem if clean_urls else page.name
        st, _, _ = http_get(f"{BASE}/{route}")
        if st != 200:
            fail(f"GET /{route} -> {st}", errors)


def main() -> int:
    global ROOT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--web", action="store_true", help="Expect web-only Contacto ficha links")
    parser.add_argument("--clean-urls", action="store_true", help="Request extensionless product paths")
    parser.add_argument("--static-only", action="store_true", help="Check files without a server")
    args = parser.parse_args()
    ROOT = args.root.resolve()
    app_js = (ROOT / "app.js").read_text(encoding="utf-8")
    mapping = app_js.partition("const PRINTIT_DELIVERY_VIDEO = {")[2].partition("};")[0]
    video_map = dict(re.findall(r"'([^']+)': '([^']+)'", mapping))
    errors: list[str] = []
    for path in html_files():
        check_static_page(path, errors, video_map, args.web)
    check_app_js(errors)
    check_css(errors)
    check_sitemap(errors)
    if not args.static_only:
        check_http(errors, args.clean_urls)
    if errors:
        print(f"SMOKE FAIL ({len(errors)})")
        for item in errors:
            print(" -", item)
        return 1
    print("SMOKE PASS")
    print(f" pages={len(html_files())} base={'static only' if args.static_only else BASE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
