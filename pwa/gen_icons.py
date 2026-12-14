#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成揽月集 PWA 图标（纯标准库，无第三方依赖）。

设计沿用主源 favicon 的「深蓝底 + 米白月牙」：
  · 背景  #0a0f1c（--ink）
  · 月亮  #f2e4c4（--moon）
  · 阴影  #0b1220（--ink-2），自右上叠上，形成月牙

输出：
  assets/icon-192.png      any
  assets/icon-512.png      any
  assets/maskable-192.png  maskable（图案缩到安全区，背景铺满）
  assets/maskable-512.png  maskable

用法：python3 infra/sites/moonlight-hub/pwa/gen_icons.py
"""
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, os.pardir, "assets")

BG = (0x0A, 0x0F, 0x1C)      # --ink
MOON = (0xF2, 0xE4, 0xC4)     # --moon
SHADOW = (0x0B, 0x12, 0x20)   # --ink-2


def _mix(a, b, t):
    t = 0.0 if t < 0 else (1.0 if t > 1 else t)
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def _coverage(d):
    """像素中心到圆边界的距离 d（内负外正）→ 覆盖率 0..1。"""
    return max(0.0, min(1.0, 0.5 - d))


def render(size, scale=1.0, maskable=False):
    """scale: 图案相对画面的缩放（maskable 用 0.72 留安全区）。"""
    R = size * 0.36 * scale          # 月亮半径
    cx, cy = size * 0.48, size * 0.52  # 月亮中心（略偏左下）
    Rs = R * 0.92                      # 阴影圆半径
    cxs, cys = cx + R * 0.72, cy - R * 0.72  # 阴影圆心（右上）
    half = size / 2.0
    rows = []
    inv = 1.0 / size
    for y in range(size):
        py = (y + 0.5) * inv * size
        row = bytearray()
        for x in range(size):
            px = (x + 0.5) * inv * size
            d1 = ((px - cx) ** 2 + (py - cy) ** 2) ** 0.5 - R
            a1 = _coverage(d1)
            d2 = ((px - cxs) ** 2 + (py - cys) ** 2) ** 0.5 - Rs
            a2 = _coverage(d2)
            # 先背景 -> 月亮 -> 阴影
            c = BG
            c = _mix(c, MOON, a1)
            c = _mix(c, SHADOW, a2 * a1)
            row += bytes(c)
        rows.append(bytes(row))
    return rows


def write_png(path, rows):
    h = len(rows)
    w = len(rows[0]) // 3
    raw = b"".join(b"\x00" + r for r in rows)
    comp = zlib.compress(raw, 9)

    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data
                + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", comp)
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    return len(png)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, 1.0, False),
        ("icon-512.png", 512, 1.0, False),
        ("maskable-192.png", 192, 0.72, True),
        ("maskable-512.png", 512, 0.72, True),
    ]
    for name, size, scale, mask in jobs:
        rows = render(size, scale, mask)
        n = write_png(os.path.join(OUT, name), rows)
        print(f"{name:20s} {size}x{size}  {n} B")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
