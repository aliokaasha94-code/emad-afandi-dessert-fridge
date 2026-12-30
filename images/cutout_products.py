"""Extract clean transparent RGBA cutouts from black-background Emad Afandi studio photos.

Uses conservative outer flood-fill so dark chocolate stays 100% solid, removes faint bottom
mirror reflection below the wooden tray, crops tightly, and saves fast 512px WebP cutouts.
"""
from __future__ import annotations

from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(r"C:\Users\user\OneDrive\Documents\GitHub\تلاجة-الديزرت")
SRC_DIR = ROOT / "images" / "products"
OUT_DIR = ROOT / "images" / "vitrine"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def flood_fill_black_bg(img: Image.Image, threshold: int = 16) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()

    def is_bg(x: int, y: int) -> bool:
        r, g, b, _ = px[x, y]
        return max(r, g, b) <= threshold

    # Seed from all 4 borders
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(x, y):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            if is_bg(x, y):
                visited[y * w + x] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx] and is_bg(nx, ny):
                    visited[idx] = 1
                    q.append((nx, ny))

    # Feather 1px dark rim bordering transparent pixels to kill black halos
    alpha_band = rgba.getchannel("A")
    # Remove faint isolated speckles (mirror reflection wisps) below main tray
    return rgba


def trim_mirror_reflection(rgba: Image.Image, has_tray: bool = True) -> Image.Image:
    """Detect the horizontal dark gap between wooden tray bottom and its faint reflection."""
    w, h = rgba.size
    px = rgba.load()
    if not has_tray:
        # For tiramisu cups sitting on glossy black mirror: cut below cup bottom using alpha/brightness drop
        row_bright = []
        for y in range(h):
            s = 0.0
            cnt = 0
            for x in range(w):
                r, g, b, a = px[x, y]
                if a > 20:
                    s += max(r, g, b)
                    cnt += 1
            row_bright.append((cnt, s / cnt if cnt else 0))
        # Find main cup bottom (first big drop in row brightness after middle of image)
        cut_y = h
        peak = max((b for y, (c, b) in enumerate(row_bright) if y > h * 0.45 and c > w * 0.12), default=0)
        if peak > 30:
            for y in range(int(h * 0.62), h - 2):
                c, b = row_bright[y]
                if c < w * 0.05 or b < 45:
                    cut_y = y
                    break
        if cut_y < h - 5:
            for y in range(cut_y, h):
                for x in range(w):
                    px[x, y] = (0, 0, 0, 0)
        return rgba

    # For wooden-tray studio shots: find widest bright row (the wooden tray base),
    # then look slightly below it for the sharp luminance drop before the reflection.
    row_stats = []
    for y in range(h):
        bright_cnt = 0
        non_t = 0
        lum_sum = 0.0
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 10:
                non_t += 1
                m = max(r, g, b)
                lum_sum += m
                if m > 42:
                    bright_cnt += 1
        row_stats.append((non_t, bright_cnt, lum_sum / non_t if non_t else 0))

    # Start scanning after 58% of height to locate the dark band under the tray front edge
    start_y = int(h * 0.58)
    tray_peak_y = max(range(start_y, int(h * 0.85)), key=lambda y: row_stats[y][1])
    cut_y = h
    for y in range(tray_peak_y + 1, h - 2):
        non_t, bright_cnt, avg_lum = row_stats[y]
        if bright_cnt < max(12, int(row_stats[tray_peak_y][1] * 0.25)) or avg_lum < 34:
            cut_y = y
            break
    if cut_y < h - 4:
        for y in range(cut_y, h):
            for x in range(w):
                px[x, y] = (0, 0, 0, 0)
    return rgba


def process_one(src_path: Path, out_name: str, is_cup: bool = False, threshold: int = 16, skip_reflection: bool = False) -> None:
    img = Image.open(src_path)
    rgba = flood_fill_black_bg(img, threshold=threshold)
    if not skip_reflection:
        rgba = trim_mirror_reflection(rgba, has_tray=not is_cup)

    # Smooth alpha edge gently
    a = rgba.getchannel("A")
    # Remove any isolated low-alpha fringe pixels
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    rgba.putalpha(a)

    bbox = rgba.getbbox()
    if bbox:
        pad = 10
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(rgba.width, bbox[2] + pad)
        y1 = min(rgba.height, bbox[3] + pad)
        rgba = rgba.crop((x0, y0, x1, y1))

    # Resize to crisp 512px max dimension for fast mobile loading
    rgba.thumbnail((512, 512), Image.Resampling.LANCZOS)
    out_path = OUT_DIR / f"{out_name}.webp"
    rgba.save(out_path, format="WEBP", quality=88, method=6)
    print(f"OK {out_path.name} ({rgba.size[0]}x{rgba.size[1]}, {out_path.stat().st_size // 1024}KB)")


def main() -> None:
    generated_heroes = {"san_sebastian", "red_velvet", "matilda_cake", "mega_stick"}
    for p in sorted(SRC_DIR.iterdir()):
        if p.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg"}:
            continue
        stem = p.stem
        is_cup = stem.endswith("_tiramisu_cup")
        is_dark = stem in {"matilda_cake", "molten_cake", "chocolate_cheesecake", "oreo_cheesecake", "nutella_cheesecake", "giant_rocher_trompe_l_oeil", "coffee_bean_trompe_l_oeil", "coffee_cup_trompe_l_oeil"}
        thr = 12 if is_dark else 16
        skip_ref = stem in generated_heroes
        process_one(p, stem, is_cup=is_cup, threshold=thr, skip_reflection=skip_ref)


if __name__ == "__main__":
    main()
