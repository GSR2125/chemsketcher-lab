"""Generate an original clean-room ChemSketcher Lab icon (PNG + multi-size ICO).

Uses only the Python standard library (struct, zlib, math) — zero external assets
or third-party artwork. Motif: crisp geometric hexagon with three conjugated bond
bars and a stylized node dot on a rounded deep-slate/teal gradient badge.
"""
import math
import os
import struct
import zlib


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def dist_to_segment(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    dx, dy = bx - ax, by - ay
    denom = dx * dx + dy * dy
    if denom == 0:
        return math.hypot(px - ax, py - ay)
    t = clamp(((px - ax) * dx + (py - ay) * dy) / denom)
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def rounded_rect_sdf(px: float, py: float, half: float, radius: float) -> float:
    qx = abs(px - 0.5) - (half - radius)
    qy = abs(py - 0.5) - (half - radius)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - radius


def render_rgba(size: int) -> bytes:
    buf = bytearray(size * size * 4)
    # Regular hexagon vertices centered at (0.5, 0.5)
    hex_r = 0.30
    verts = [
        (0.5 + hex_r * math.cos(math.radians(60 * i - 30)),
         0.5 + hex_r * math.sin(math.radians(60 * i - 30)))
        for i in range(6)
    ]
    # Inner double-bond segments (clean-room aromatic representation)
    inner_r = 0.225
    inner_verts = [
        (0.5 + inner_r * math.cos(math.radians(60 * i - 30)),
         0.5 + inner_r * math.sin(math.radians(60 * i - 30)))
        for i in range(6)
    ]
    double_pairs = [(0, 1), (2, 3), (4, 5)]
    stroke_w = 0.028
    inner_w = 0.020
    aa = 1.4 / size

    for y in range(size):
        py = (y + 0.5) / size
        for x in range(size):
            px = (x + 0.5) / size
            sdf = rounded_rect_sdf(px, py, 0.455, 0.11)
            bg_alpha = clamp(0.5 - sdf / aa)
            if bg_alpha <= 0:
                continue

            # Original slate-to-teal gradient badge
            t = clamp((px * 0.45 + py * 0.75))
            r = 16 + (13 - 16) * t
            g = 42 + (116 - 42) * t
            b = 67 + (132 - 67) * t

            # Subtle inner highlight rim
            if -0.022 < sdf < 0:
                rim = clamp(1.0 + sdf / 0.022) * 0.16
                r = r * (1 - rim) + 220 * rim
                g = g * (1 - rim) + 245 * rim
                b = b * (1 - rim) + 250 * rim

            # Hexagon outer edges
            min_edge = min(
                dist_to_segment(px, py, *verts[i], *verts[(i + 1) % 6])
                for i in range(6)
            )
            # Inner conjugated bonds
            min_inner = min(
                dist_to_segment(px, py, *inner_verts[i], *inner_verts[j])
                for i, j in double_pairs
            )
            # Small central accent diamond/circle (represents spectroscopy peak / lab node)
            node_d = math.hypot(px - 0.5, py - 0.5) - 0.048

            fg = max(
                clamp((stroke_w - min_edge) / aa + 0.5),
                clamp((inner_w - min_inner) / aa + 0.5),
            )
            accent = clamp(0.5 - node_d / aa)

            # White bond strokes
            r = r * (1 - fg) + 246 * fg
            g = g * (1 - fg) + 251 * fg
            b = b * (1 - fg) + 252 * fg

            # Warm amber lab node accent
            r = r * (1 - accent) + 244 * accent
            g = g * (1 - accent) + 185 * accent
            b = b * (1 - accent) + 66 * accent

            idx = (y * size + x) * 4
            buf[idx] = int(clamp(r, 0, 255))
            buf[idx + 1] = int(clamp(g, 0, 255))
            buf[idx + 2] = int(clamp(b, 0, 255))
            buf[idx + 3] = int(clamp(bg_alpha * 255, 0, 255))
    return bytes(buf)


def make_png(size: int, rgba: bytes) -> bytes:
    raw = bytearray()
    stride = size * 4
    for y in range(size):
        raw.append(0)
        raw.extend(rgba[y * stride:(y + 1) * stride])

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")


def make_ico(png_entries: list[tuple[int, bytes]]) -> bytes:
    header = struct.pack("<HHH", 0, 1, len(png_entries))
    offset = 6 + 16 * len(png_entries)
    dir_entries = bytearray()
    body = bytearray()
    for size, data in png_entries:
        dim = 0 if size >= 256 else size
        dir_entries.extend(struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(data), offset))
        body.extend(data)
        offset += len(data)
    return header + bytes(dir_entries) + bytes(body)


def main() -> None:
    out_dir = os.path.join(os.path.dirname(__file__), "..", "build")
    os.makedirs(out_dir, exist_ok=True)
    sizes = [16, 32, 48, 64, 128, 256]
    entries = []
    for sz in sizes:
        png = make_png(sz, render_rgba(sz))
        entries.append((sz, png))
        if sz == 256:
            with open(os.path.join(out_dir, "icon.png"), "wb") as f:
                f.write(png)
    with open(os.path.join(out_dir, "icon.ico"), "wb") as f:
        f.write(make_ico(entries))
    print("Generated build/icon.png and build/icon.ico")


if __name__ == "__main__":
    main()
