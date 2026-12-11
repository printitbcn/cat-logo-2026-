#!/usr/bin/env python3
"""Rebuild the six catalogue filter thumbnails from the originals with Pillow."""

from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "miniaturas" / "filtros"
# 56 CSS px × 2 (large-screen layout) × 3 (device density), plus hover scale.
EDGE = 384
SRGB = ImageCms.createProfile("sRGB")

# Source, scale within the tile, vertical position for the cover crops (None = contain).
THUMBS = {
    "luminarias": ("media/home/luminaria-disco.jpg", 0.82, None),
    "lightbox": ("media/home/lightbox-lancha.jpg", 1, None),
    "totems": ("media/aplicaciones/totems/2.jpg", 1, None),
    "aereos": ("media/aplicaciones/aereos/exteirior-cubo.jpg", 0.8, 0.88),
    "viste-tu-espacio": ("media/home/viste-terracota-gris.jpg", 1, None),
    "rigidos": ("media/home/rigidos-degvid-12.png", 1, 1),
}


def build_thumb(source: Path, tile_scale: float, crop_y: float | None) -> Image.Image:
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original)
        icc = image.info.get("icc_profile")
        if icc:
            image = ImageCms.profileToProfile(
                image, ImageCms.ImageCmsProfile(BytesIO(icc)), SRGB, outputMode="RGB"
            )
        else:
            image = image.convert("RGB")

    inner = round(EDGE * tile_scale)
    if crop_y is None:
        image = ImageOps.contain(image, (inner, inner), Image.Resampling.LANCZOS)
    else:
        side = min(image.size)
        x = (image.width - side) / 2
        y = (image.height - side) * crop_y
        image = image.resize(
            (inner, inner), Image.Resampling.LANCZOS, box=(x, y, x + side, y + side)
        )

    tile = Image.new("RGBA", (EDGE, EDGE))
    tile.paste(image, ((EDGE - image.width) // 2, (EDGE - image.height) // 2))
    return tile


def main() -> None:
    DEST.mkdir(parents=True, exist_ok=True)
    for name, (source, zoom, crop_y) in THUMBS.items():
        build_thumb(ROOT / source, zoom, crop_y).save(DEST / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main()
