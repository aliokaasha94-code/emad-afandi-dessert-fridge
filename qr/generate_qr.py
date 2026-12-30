"""Generate a transparent-background QR code (SVG + RGBA PNG) for the Dessert Fridge only.

Usage:
  python qr/generate_qr.py --url "https://example.com/dessert-fridge" --size 1024
"""
from __future__ import annotations

import argparse
from pathlib import Path
import qrcode
from qrcode.constants import ERROR_CORRECT_H

OUT_DIR = Path(__file__).resolve().parent
DEFAULT_URL = "https://emad-menu-app.pages.dev/dessert-fridge-preview"


def generate_svg(matrix: list[list[bool]], out_path: Path, color: str = "#2b2118", border: int = 2) -> None:
    size = len(matrix)
    total = size + border * 2
    rects = []
    for r, row in enumerate(matrix):
        for c, val in enumerate(row):
            if val:
                rects.append(f'<rect x="{c + border}" y="{r + border}" width="1" height="1"/>')
    # Explicitly NO background <rect> so the SVG stays 100% transparent.
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total} {total}" '
        f'width="{total * 16}" height="{total * 16}" shape-rendering="crispEdges">\n'
        f'  <g fill="{color}">\n    ' + "".join(rects) + "\n  </g>\n</svg>\n"
    )
    out_path.write_text(svg, encoding="utf-8")


def generate_png(qr: qrcode.QRCode, out_path: Path, size: int = 1024, color: tuple[int, int, int, int] = (43, 33, 24, 255)) -> None:
    img = qr.make_image(fill_color="black", back_color="white").convert("RGBA")
    pixels = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = pixels[x, y]
            if r > 128 and g > 128 and b > 128:
                pixels[x, y] = (0, 0, 0, 0)  # fully transparent
            else:
                pixels[x, y] = color
    img = img.resize((size, size), resample=0)  # NEAREST to keep crisp QR modules
    img.save(out_path, format="PNG")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate transparent QR for Dessert Fridge")
    parser.add_argument("--url", default=DEFAULT_URL, help="Target URL for the Dessert Fridge page")
    parser.add_argument("--size", type=int, default=1024, help="Output PNG pixel size (square)")
    parser.add_argument("--color", default="#2b2118", help="Module hex color")
    args = parser.parse_args()

    hex_c = args.color.lstrip("#")
    rgba = (int(hex_c[0:2], 16), int(hex_c[2:4], 16), int(hex_c[4:6], 16), 255)

    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_H,
        box_size=12,
        border=2,
    )
    qr.add_data(args.url)
    qr.make(fit=True)

    matrix = qr.get_matrix()
    svg_path = OUT_DIR / "dessert-fridge-qr.svg"
    png_path = OUT_DIR / "dessert-fridge-qr.png"

    generate_svg(matrix, svg_path, color=args.color, border=2)
    generate_png(qr, png_path, size=args.size, color=rgba)

    print(f"Generated SVG: {svg_path}")
    print(f"Generated PNG: {png_path} ({args.size}x{args.size} RGBA transparent)")
    print(f"Encoded URL (PREVIEW ONLY): {args.url}")


if __name__ == "__main__":
    main()
