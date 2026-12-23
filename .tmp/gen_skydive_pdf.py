# -*- coding: utf-8 -*-
"""Generate Skydive research note PDF from markdown, embedding Microsoft YaHei."""
import pymupdf as fitz

MD = r"D:/Users/mhaoz/WorkBuddy/2026-12-12-23-36-54/lanyueji/.tmp/skydive-notes.md"
OUT = r"D:/Users/mhaoz/WorkBuddy/2026-12-12-23-36-54/lanyueji/yanbao/reports/pdfs/29-skydive-openai-notes.pdf"

FN = r"C:/Windows/Fonts/msyh.ttc"
FB = r"C:/Windows/Fonts/msyhbd.ttc"

fn = fitz.Font(fontfile=FN)
fb = fitz.Font(fontfile=FB)

PAGE_W, PAGE_H = 595, 842
MARGIN = 52
CONTENT_W = PAGE_W - 2 * MARGIN

doc = fitz.open()
page = doc.new_page(width=PAGE_W, height=PAGE_H)
tw = fitz.TextWriter(page.rect)

y = MARGIN + 4

def ensure_page(needed_h):
    global page, tw, y
    if y + needed_h > PAGE_H - MARGIN:
        tw.write_text(page)
        page = doc.new_page(width=PAGE_W, height=PAGE_H)
        tw = fitz.TextWriter(page.rect)
        y = MARGIN + 4

def measure(t, size, bold=False):
    f = fb if bold else fn
    return f.text_length(t, fontsize=size)

def draw_runs(x, runs, size, lh):
    """runs: list of (text, bold). Lay out character-wise, wrap at CONTENT_W."""
    global y
    cx = x
    for text, bold in runs:
        if not text:
            continue
        # character-wise placement (CJK-friendly), word boundary for latin
        i = 0
        while i < len(text):
            # try to grab a chunk that fits on current line
            j = i + 1
            while j <= len(text):
                w = measure(text[i:j], size, bold)
                if cx + w > x + CONTENT_W and j > i + 1:
                    break
                j += 1
            chunk = text[i:j-1] if (j <= len(text) and cx + measure(text[i:j], size, bold) > x + CONTENT_W) else text[i:j]
            if not chunk:
                chunk = text[i:i+1]
            w = measure(chunk, size, bold)
            if cx + w > x + CONTENT_W:
                ensure_page(lh)
                cx = x
                y += lh
                w = measure(chunk, size, bold)
            tw.append((cx, y), chunk, font=(fb if bold else fn), fontsize=size)
            cx += w
            i += len(chunk)

def newline(lh):
    global y
    y += lh

def emit_para(text, size=10.5, indent=0.0, lh=None, gap=3.0, bold_first=False):
    global y
    lh = lh or size * 1.62
    ensure_page(lh + gap)
    # parse inline **bold**
    runs = []
    parts = text.split("**")
    for k, p in enumerate(parts):
        if not p:
            continue
        runs.append((p, (k % 2 == 1)))
    x = MARGIN + indent
    draw_runs(x, runs, size, lh)
    y += lh + gap

def emit_list(text, size=10.5, lh=None, gap=2.0):
    emit_para("- " + text, size=size, indent=14, lh=lh, gap=gap)

def emit_h1(text):
    global y
    lh = 30
    ensure_page(lh + 10)
    draw_runs(MARGIN, [(text, True)], 20, lh)
    y += lh + 12
    # rule
    tw.append((MARGIN, y), "\u2500" * 62, font=fn, fontsize=9)
    y += 18

def emit_h2(text):
    global y
    lh = 24
    ensure_page(lh + 10)
    draw_runs(MARGIN, [(text, True)], 14, lh)
    y += lh + 10

def emit_h3(text):
    global y
    lh = 20
    ensure_page(lh + 6)
    draw_runs(MARGIN, [(text, True)], 12, lh)
    y += lh + 6

def emit_meta(text):
    emit_para(text, size=9.5, gap=2.0)

with open(MD, encoding="utf-8") as fh:
    lines = [l.rstrip("\n") for l in fh]

for line in lines:
    s = line.strip()
    if not s:
        y += 4
        continue
    if s.startswith("# "):
        emit_h1(s[2:].strip())
    elif s.startswith("## "):
        emit_h2(s[3:].strip())
    elif s.startswith("### "):
        emit_h3(s[4:].strip())
    elif s.startswith("- "):
        emit_list(s[2:].strip())
    elif s == "---":
        y += 6
    elif s.startswith("**") and s.endswith("**") and s.count("**") == 2:
        emit_para(s, size=10.5, gap=3.0)
    else:
        emit_para(s, size=10.5, gap=3.0)

tw.write_text(page)
doc.save(OUT)
print("saved", OUT, "pages:", doc.page_count)
