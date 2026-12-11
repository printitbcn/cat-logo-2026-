#!/usr/bin/env python3
"""Re-edit ON/OFF técnico: hard cuts → ease-in-out crossfades, one screw-detail hold."""
from __future__ import annotations

import os
import shutil
import subprocess
import sys

# --- adjust here ---
XFADE = 0.70  # crossfade duration in seconds (keep 0.6–0.8)
# -------------------

ZOOM = 0.05  # max 5 %
MIN_SHOT = 1.80  # must be > XFADE
W, H = 1080, 1920
FPS = 50
TARGET_DUR = 21.48
CRF = 18

WORK = "/tmp/onoff-tecnico-work/build"
SRC = (
    "/Users/printitprojects/Desktop/STEPH - PRINT IT/Design & Web/Brochure 2026 "
    "/PRINT-IT-PROP-CATALOGO/media/aplicaciones/luminarias/LUMINARIA ON OFF S12 DEF TECNICO .mov"
)
DST = (
    "/Users/printitprojects/Desktop/STEPH - PRINT IT/Design & Web/Brochure 2026 "
    "/PRINT-IT-PROP-CATALOGO/media/web/aplicaciones/luminarias/on-off-s12-tecnico.mp4"
)

# (start, end, zoom) zoom: "in" toward detail, "out" pull back, "none"
# 3.14–3.76 stutter cluster dropped; keep one close screw hold at 3.78–3.92
SHOTS = [
    (0.00, 0.38, "in"),     # wide empty frame → join detail
    (0.42, 1.22, "out"),    # two profiles joining → wide
    (1.26, 1.82, "in"),     # assembled frame → corner
    (1.86, 3.12, "in"),     # corner screws → closer hold
    (3.78, 3.92, "none"),   # unique screw/rod detail (was 3.3–3.9 jump cuts)
    (3.96, 5.98, "in"),     # hex key → rod CU
    (6.14, 7.32, "out"),    # rod in bushing → LED insert
    (7.36, 8.22, "none"),   # LED panel into frame
    (8.26, 10.26, "in"),    # hanging white → LED interior
    (10.30, 10.92, "none"),  # LED strips CU
    (10.96, 14.08, "none"),  # fabric approaching
    (14.12, 16.92, "out"),   # fabric + profile → hero
    (16.96, 21.48, "none"),  # hanging hero lights up
]


def run(cmd, check=True):
    pretty = cmd if len(cmd) <= 10 else cmd[:8] + ["..."]
    print("+", " ".join(pretty))
    return subprocess.run(cmd, check=check)


def probe_duration(path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            path,
        ],
        text=True,
    ).strip()
    return float(out)


def extract_shot(src: str, start: float, end: float, dest: str) -> None:
    run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            f"{start:.4f}",
            "-to",
            f"{end:.4f}",
            "-i",
            src,
            "-an",
            "-vf",
            f"fps={FPS},scale={W}:{H}:flags=lanczos,format=yuv420p",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "12",
            "-pix_fmt",
            "yuv420p",
            dest,
        ]
    )


def slow_and_zoom(src: str, dest: str, zoom_mode: str) -> None:
    dur = probe_duration(src)
    factor = 1.0
    if dur < MIN_SHOT:
        factor = MIN_SHOT / max(dur, 0.05)
    out_dur = dur * factor
    nframes = max(int(round(out_dur * FPS)), 2)
    # smoothstep e = p^2*(3-2p): ease-in-out, no linear pops at start/end
    p = f"(on/{nframes})"
    ease = f"pow({p},2)*(3-2*({p}))"
    if zoom_mode == "in":
        zexpr = f"1+{ZOOM}*{ease}"
    elif zoom_mode == "out":
        zexpr = f"1+{ZOOM}*(1-{ease})"
    else:
        zexpr = "1"
    vf = (
        f"setpts=PTS*{factor:.6f},"
        f"fps={FPS},"
        f"zoompan=z='{zexpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
        f":d=1:s={W}x{H}:fps={FPS},"
        f"format=yuv420p"
    )
    run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            src,
            "-an",
            "-vf",
            vf,
            "-t",
            f"{out_dur:.4f}",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "12",
            "-pix_fmt",
            "yuv420p",
            dest,
        ]
    )


def xfade_chain(shots: list[str], dest: str) -> None:
    n = len(shots)
    durs = [probe_duration(s) for s in shots]
    print("shot durations after zoom:", [round(d, 3) for d in durs])
    for i, d in enumerate(durs):
        if d <= XFADE:
            raise SystemExit(f"shot {i} duration {d:.3f}s <= XFADE {XFADE}")
    total = sum(durs) - XFADE * (n - 1)
    print(f"xfade timeline {total:.3f}s → stretch to {TARGET_DUR:.3f}s  (XFADE={XFADE})")

    inputs: list[str] = []
    for s in shots:
        inputs += ["-i", s]

    parts = []
    labels = []
    for i in range(n):
        parts.append(f"[{i}:v]setpts=PTS-STARTPTS,fps={FPS},format=yuv420p[v{i}]")
        labels.append(f"[v{i}]")

    prev = labels[0]
    offset = durs[0] - XFADE
    for i in range(1, n):
        out = f"[x{i}]" if i < n - 1 else "[vx]"
        parts.append(
            f"{prev}{labels[i]}xfade=transition=fade:duration={XFADE}:offset={offset:.4f}{out}"
        )
        prev = out
        offset += durs[i] - XFADE

    stretch = TARGET_DUR / total if total > 0 else 1.0
    parts.append(
        f"{prev}setpts=PTS*{stretch:.8f},fps={FPS},trim=duration={TARGET_DUR:.4f},"
        f"setpts=PTS-STARTPTS,format=yuv420p,setsar=1[vout]"
    )
    fc = ";".join(parts)
    print("filter_complex length", len(fc))

    run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            *inputs,
            "-filter_complex",
            fc,
            "-map",
            "[vout]",
            "-an",
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            str(CRF),
            "-profile:v",
            "high",
            "-pix_fmt",
            "yuv420p",
            "-colorspace",
            "bt709",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-movflags",
            "+faststart",
            "-r",
            str(FPS),
            dest,
        ]
    )


def main() -> int:
    if not os.path.isfile(SRC):
        print("missing source", SRC, file=sys.stderr)
        return 1
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK, exist_ok=True)
    print(f"source {probe_duration(SRC):.3f}s  shots={len(SHOTS)}  XFADE={XFADE}")

    zoomed = []
    for i, (a, b, z) in enumerate(SHOTS):
        raw = os.path.join(WORK, f"raw_{i:02d}.mp4")
        zpath = os.path.join(WORK, f"z_{i:02d}.mp4")
        print(f"  shot {i}: {a:.2f}–{b:.2f} ({b - a:.2f}s) zoom={z}")
        extract_shot(SRC, a, b, raw)
        slow_and_zoom(raw, zpath, z)
        zoomed.append(zpath)

    tmp_out = os.path.join(WORK, "out.mp4")
    xfade_chain(zoomed, tmp_out)
    os.makedirs(os.path.dirname(DST), exist_ok=True)
    shutil.copy2(tmp_out, DST)
    final = probe_duration(DST)
    print(f"wrote {DST}  duration={final:.3f}s (target {TARGET_DUR:.3f})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
