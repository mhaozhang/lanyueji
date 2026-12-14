#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
每日社交媒体纪要 · 静态站发布器（零依赖，仅 Python3 标准库）

用法：
    python3 publish.py
    python3 publish.py --src /opt/briefs --out /opt/site

约定：
    /opt/briefs/2026-11-03.md   ← 机器人每天产出（markdown + frontmatter）
    /opt/site/index.html        ← 自动重建的目录页
    /opt/site/daily/2026-11-03.html

markdown 约定（机器人只需照这个写）：
    ---
    date: 2026-11-03
    title: 每日社交媒体纪要
    summary: 一句话总览
    ---

    ## Elon Musk
    > 核心观点一句话
    - 要点
    - 要点
    原文：<https://x.com/xxx/status/123>

    ## Sam Altman
    ...

    ## Cathie Wood
    ...
"""

import argparse
import html
import os
import re
import sys
from datetime import datetime
from pathlib import Path

# ---------------------------------------------------------------- 人物配色
PEOPLE = {
    "musk":     {"label": "Musk",     "color": "#e5e7eb", "tint": "#1f232e", "en": "Elon Musk"},
    "altman":   {"label": "Altman",   "color": "#38bdf8", "tint": "#1f232e", "en": "Sam Altman"},
    "wood":     {"label": "Wood",     "color": "#fb923c", "tint": "#1f232e", "en": "Cathie Wood"},
    "amodei":   {"label": "Amodei",   "color": "#a78bfa", "tint": "#1f232e", "en": "Dario Amodei"},
    "karpathy": {"label": "Karpathy", "color": "#34d399", "tint": "#1f232e", "en": "Andrej Karpathy"},
    "lecun":    {"label": "LeCun",    "color": "#f472b6", "tint": "#1f232e", "en": "Yann LeCun"},
    "nadella":  {"label": "Nadella",  "color": "#60a5fa", "tint": "#1f232e", "en": "Satya Nadella"},
    "hassabis": {"label": "Hassabis", "color": "#818cf8", "tint": "#1f232e", "en": "Demis Hassabis"},
    "jensen":   {"label": "Jensen",   "color": "#a3e635", "tint": "#1f232e", "en": "Jensen Huang"},
    "huang":    {"label": "Jensen",   "color": "#a3e635", "tint": "#1f232e", "en": "Jensen Huang"},
    "sacks":    {"label": "Sacks",    "color": "#fbbf24", "tint": "#1f232e", "en": "David Sacks"},
    "dalio":    {"label": "Dalio",    "color": "#2dd4bf", "tint": "#1f232e", "en": "Ray Dalio"},
    "burry":    {"label": "Burry",    "color": "#f87171", "tint": "#1f232e", "en": "Michael Burry"},
    "gurley":   {"label": "Gurley",   "color": "#94a3b8", "tint": "#1f232e", "en": "Bill Gurley"},
    "andreessen":{"label": "Andreessen","color": "#e879f9", "tint": "#1f232e", "en": "Marc Andreessen"},
    # —— 交易 / 宏观 / 投资派（2026-11-04 新增，X handle 见 FOCUS_HANDLES）
    "burns":    {"label": "Burns",    "color": "#f59e0b", "tint": "#1f232e", "en": "Steve Burns"},
    "shannon":  {"label": "Shannon",  "color": "#22d3ee", "tint": "#1f232e", "en": "Brian Shannon"},
    "sonders":  {"label": "Sonders",  "color": "#c084fc", "tint": "#1f232e", "en": "Liz Ann Sonders"},
    "feroldi":  {"label": "Feroldi",  "color": "#4ade80", "tint": "#1f232e", "en": "Brian Feroldi"},
    "amit":     {"label": "Amit",     "color": "#fb7185", "tint": "#1f232e", "en": "Amit"},
    # Serenity 的真实 handle 是 @aleabitoreddit（@serenity 是误认）；两个 key 指向同一人，
    # 这样 md 标题写 "Serenity" 或 "@aleabitoreddit" 都能认出来
    "serenity": {"label": "Serenity", "color": "#7dd3fc", "tint": "#1f232e", "en": "Serenity"},
    "aleabitoreddit": {"label": "Serenity", "color": "#7dd3fc", "tint": "#1f232e", "en": "Serenity"},
    # 已移除：henrich / @northmantrader —— 2026-11-04 起账号转受保护，公开渠道抓不到
}

# 名单里没登记的人也不该变成“其他”：按名字散列固定取色，同一人永远同一色
EXTRA_COLORS = [
    "#c084fc", "#67e8f9", "#fca5a5", "#fcd34d", "#6ee7b7",
    "#93c5fd", "#f9a8d4", "#fdba74", "#a5b4fc", "#86efac",
]

# 展示用的关注对象（只影响顶栏文案与副标题，不影响解析）
FOCUS = ["Elon Musk", "Sam Altman", "Cathie Wood", "Dario Amodei",
         "Andrej Karpathy", "Jensen Huang", "Ray Dalio", "David Sacks",
         "Steve Burns", "Brian Shannon", "Liz Ann Sonders",
         "Brian Feroldi", "Amit", "Serenity"]

# 2026-11-04 新增 6 位：handle -> 显示名（抓取端据此抓，渲染端据此对人）
X_HANDLES = {
    "sjosephburns":    "Steve Burns",     # 交易员出身，市场观点与交易心得
    "alphatrends":     "Brian Shannon",   # 技术分析，趋势跟踪
    "lizannsonders":   "Liz Ann Sonders", # 嘉信理财首席投资策略师，机构派
    "brianferoldi":    "Brian Feroldi",   # 财报与估值图形化
    "amitisinvesting": "Amit",            # 个股博主
    "aleabitoreddit":  "Serenity",        # Serenity / Serenity Research，AI 半导体供应链
}
# @northmantrader（Sven Henrich）2026-11-04 起账号转受保护，公开渠道无法获取，已从名单移除（15 -> 14）
# @serenity 是误认，真实 handle 为 @aleabitoreddit


def short_label(title: str) -> str:
    """'Dario Amodei' -> 'Amodei'；中文名原样返回"""
    t = title.strip()
    if t and all(ord(c) < 128 for c in t):
        parts = t.split()
        if len(parts) > 1:
            return parts[-1]
    return t


def fallback_person(title: str) -> dict:
    h = sum((i + 1) * ord(c) for i, c in enumerate(title))
    color = EXTRA_COLORS[h % len(EXTRA_COLORS)]
    return {"label": short_label(title), "color": color, "tint": "#f7f8fa", "en": title}


DEFAULT_PERSON = {"label": "其他", "color": "#94a3b8", "tint": "#1f232e", "en": ""}


def roster_sub(labels):
    """顶栏副标题：4 人以内直接列名字，多了就报人数"""
    return " · ".join(labels) if len(labels) <= 4 else "%d 位关注对象" % len(labels)

WEEK_CN = ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"]


def person_of(title: str) -> dict:
    t = title.lower()
    for key, meta in PEOPLE.items():
        if key in t or (meta["en"] and meta["en"].lower() in t):
            return meta
    if t.strip():
        return fallback_person(title)
    return DEFAULT_PERSON


# ---------------------------------------------------------------- 文本工具
def esc(s: str) -> str:
    return html.escape(s, quote=False)


def inline(s: str) -> str:
    """行内 markdown -> html（先转义，再上标记，避免注入）"""
    s = esc(s)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", s)
    # [text](url)
    s = re.sub(
        r"\[([^\]]+)\]\((https?://[^\s)]+)\)",
        r'<a href="\2" target="_blank" rel="noopener">\1</a>',
        s,
    )
    # <https://...>
    s = re.sub(
        r"&lt;(https?://[^\s&]+)&gt;",
        r'<a href="\1" target="_blank" rel="noopener">\1</a>',
        s,
    )
    # 裸链接：长 URL 不以原文示人，避免撑破版面
    def _bare(m):
        u = m.group(1)
        text = u if len(u) <= 42 else "链接 ↗"
        return '<a href="%s" target="_blank" rel="noopener">%s</a>' % (u, text)

    s = re.sub(r"(?<![\"'>=])(https?://[^\s<]+)", _bare, s)
    return s


def render_blocks(lines):
    """把一段连续行渲染成 html 块：列表 / 引用 / 段落"""
    out, buf, mode = [], [], None

    def flush():
        nonlocal buf, mode
        if not buf:
            mode = None
            return
        if mode == "ul":
            out.append("<ul>" + "".join("<li>%s</li>" % inline(x) for x in buf) + "</ul>")
        elif mode == "quote":
            out.append('<blockquote><p>%s</p></blockquote>' % inline(" ".join(buf)))
        else:
            out.append("<p>%s</p>" % inline(" ".join(buf)))
        buf, mode = [], None

    for raw in lines:
        line = raw.rstrip()
        if not line.strip():
            flush()
            continue
        m = re.match(r"^\s*[-*+]\s+(.*)$", line)
        if m:
            if mode != "ul":
                flush()
                mode = "ul"
            buf.append(m.group(1))
            continue
        m = re.match(r"^\s*>\s?(.*)$", line)
        if m:
            if mode != "quote":
                flush()
                mode = "quote"
            buf.append(m.group(1))
            continue
        if mode in ("ul", "quote"):
            flush()
        if re.match(r"^\s*(---+|\*\*\*+)\s*$", line):
            flush()
            out.append("<hr>")
            continue
        if line.startswith("### "):
            flush()
            out.append("<h3>%s</h3>" % inline(line[4:]))
            continue
        mode = "p"
        buf.append(line)
    flush()
    return "\n".join(out)


# ---------------------------------------------------------------- 解析
def parse_front(text: str):
    meta = {}
    body = text
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) >= 3:
            for line in parts[1].strip().splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip().strip('"').strip("'")
            body = parts[2]
    return meta, body


def split_sections(body: str):
    """按 ## 标题切分，返回 [(title, [lines])]"""
    sections, cur_title, cur = [], None, []
    for line in body.splitlines():
        if line.startswith("## "):
            if cur_title is not None:
                sections.append((cur_title, cur))
            cur_title, cur = line[3:].strip(), []
        else:
            cur.append(line)
    if cur_title is not None:
        sections.append((cur_title, cur))
    return sections


def first_quote(lines):
    for line in lines:
        m = re.match(r"^\s*>\s?(.*)$", line)
        if m and m.group(1).strip():
            return re.sub(r"\*\*|`", "", m.group(1)).strip()
    for line in lines:
        m = re.match(r"^\s*[-*+]\s+(.*)$", line)
        if m and m.group(1).strip():
            return re.sub(r"\*\*|`", "", m.group(1)).strip()
    return ""


SRC_LINE = re.compile(r"^(?P<indent>\s*)(?P<kind>原文|来源)\s*[：:]\s*(?P<rest>.*)$")
SRC_URL = re.compile(r"<?(https?://[^\s<>、，,；;）)]+)>?")


def fold_source_lines(body: str) -> str:
    """把「原文：<一条或多条 URL>」整行折叠成可点击文字。

    多人多帖、或同一行贴了两三个链接时，逐条折叠成「查看原帖 1/2/3 ↗」，
    避免长 URL 裸露撑破版面（窄屏尤其明显）。行内如有非链接说明文字（如
    「来源：NVIDIA 财报电话会」）会原样保留在链接前面。
    """
    out = []
    for line in body.split("\n"):
        m = SRC_LINE.match(line)
        if not m:
            out.append(line)
            continue
        rest = m.group("rest").strip()
        urls = SRC_URL.findall(rest)
        if not urls:
            out.append(line)
            continue
        note = SRC_URL.sub("", rest)
        note = re.sub(r"[\s、，,；;·]+", " ", note).strip(" :：-—")
        label = "查看原帖" if m.group("kind") == "原文" else "查看原文"
        if len(urls) == 1:
            links = "[%s ↗](%s)" % (label, urls[0])
        else:
            links = " · ".join(
                "[%s %d ↗](%s)" % (label, i, u) for i, u in enumerate(urls, 1)
            )
        tail = ("%s " % note) if note else ""
        out.append("%s%s：%s%s" % (m.group("indent"), m.group("kind"), tail, links))
    return "\n".join(out)


def load_brief(path: Path):
    text = path.read_text(encoding="utf-8", errors="replace")
    meta, body = parse_front(text)
    body = fold_source_lines(body)
    date = meta.get("date") or path.stem
    try:
        d = datetime.strptime(date, "%Y-%m-%d")
        week = WEEK_CN[d.weekday()]
    except Exception:
        week = ""
    sections = split_sections(body)
    people = []
    for title, lines in sections:
        info = dict(person_of(title))
        info["title"] = title
        info["quote"] = first_quote(lines)
        info["html"] = render_blocks(lines)
        people.append(info)
    return {
        "date": date,
        "week": week,
        "title": meta.get("title") or "每日社交媒体纪要",
        "summary": meta.get("summary") or "",
        "people": people,
    }


# ---------------------------------------------------------------- 样式
CSS = """:root{
  --bg:#08090d; --panel:#111319; --panel2:#161a23;
  --ink:#eef1f7; --ink2:#b6bdcb; --muted:#79808f;
  --line:#1f232e; --line2:#2a2f3d;
  --accent:#7aa2ff; --accent2:#a78bfa;
  --shadow:0 1px 2px rgba(0,0,0,.6), 0 14px 34px rgba(0,0,0,.34);
  --radius:16px;
}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;color-scheme:dark}
body{
  background:
    radial-gradient(920px 460px at 50% -140px, rgba(122,162,255,.13), transparent 72%),
    radial-gradient(720px 380px at 92% -60px, rgba(167,139,250,.09), transparent 72%),
    var(--bg);
  color:var(--ink);
  font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB",
              "Microsoft YaHei","Segoe UI",Roboto,sans-serif;
  font-size:15px; line-height:1.7; -webkit-font-smoothing:antialiased;
  min-height:100vh;
}
a{color:#8fb3ff;text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:860px;margin:0 auto;padding:0 20px 80px}

/* ---------- 顶栏 ---------- */
.topbar{
  position:sticky;top:0;z-index:20;
  background:rgba(8,9,13,.72);
  backdrop-filter:saturate(160%) blur(16px);
  -webkit-backdrop-filter:saturate(160%) blur(16px);
  border-bottom:1px solid rgba(255,255,255,.06);
}
.topbar .inner{
  max-width:860px;margin:0 auto;padding:14px 20px;
  display:flex;align-items:center;gap:12px;
}
.brand{font-weight:650;letter-spacing:-.01em;font-size:15px;color:#fff}
.brand span{color:var(--muted);font-weight:400;margin-left:8px;font-size:13px}
.topbar .spacer{flex:1}
.count{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}

/* ---------- 页头 ---------- */
.hero{padding:56px 0 26px}
.hero h1{
  font-size:32px;line-height:1.22;letter-spacing:-.025em;font-weight:700;
  background:linear-gradient(180deg,#ffffff 12%,#c3cde6 100%);
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
}
.hero p{margin-top:12px;color:var(--muted);font-size:14px;max-width:610px}

/* ---------- 搜索 ---------- */
.search{position:relative;margin:24px 0 28px}
.search input{
  width:100%;padding:12px 16px 12px 42px;
  border:1px solid var(--line);border-radius:12px;background:#0d0f15;
  font-size:14px;color:var(--ink);outline:none;
  transition:border-color .18s, box-shadow .18s, background .18s;
}
.search input::placeholder{color:#5b6273}
.search input:focus{
  border-color:rgba(122,162,255,.55);background:#0f1219;
  box-shadow:0 0 0 4px rgba(122,162,255,.10);
}
.search svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);opacity:.45;color:#7d8698}

/* ---------- 列表 ---------- */
.list{display:flex;flex-direction:column;gap:12px}
.card{
  display:block;background:linear-gradient(180deg,var(--panel2),var(--panel));
  border:1px solid var(--line);
  border-radius:var(--radius);padding:18px 20px;
  box-shadow:var(--shadow);transition:transform .16s, box-shadow .16s, border-color .16s;
}
.card:hover{
  transform:translateY(-1px);
  border-color:rgba(122,162,255,.38);
  box-shadow:0 2px 4px rgba(0,0,0,.5), 0 16px 40px rgba(0,0,0,.45);
  text-decoration:none;
}
.card-head{display:flex;align-items:baseline;gap:10px;margin-bottom:12px}
.card-date{font-size:17px;font-weight:650;letter-spacing:-.01em;color:#fff}
.card-week{font-size:12px;color:var(--muted)}
.card-summary{
  font-size:13px;color:var(--ink2);margin:-4px 0 12px;
  padding-left:11px;border-left:2px solid rgba(122,162,255,.45);
}
.rows{display:flex;flex-direction:column;gap:9px}
.row{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.6}
.dot{
  width:7px;height:7px;border-radius:50%;margin-top:8px;flex:0 0 auto;
}
.row .who{font-weight:600;flex:0 0 auto;min-width:66px;font-size:13px}
.row .txt{color:var(--ink2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

/* ---------- 详情 ---------- */
.back{
  display:inline-flex;align-items:center;gap:6px;
  font-size:13px;color:var(--muted);margin:26px 0 18px;
}
.back:hover{color:var(--ink);text-decoration:none}
.article{background:linear-gradient(180deg,var(--panel2),var(--panel));
  border:1px solid var(--line);border-radius:var(--radius);
  box-shadow:var(--shadow);padding:34px 36px}
.article .kicker{font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:#8fb3ff;font-weight:650;opacity:.9}
.article h1{font-size:27px;letter-spacing:-.02em;margin:8px 0 6px;font-weight:700;color:#fff}
.article .sub{color:var(--muted);font-size:13px}
.article .lead{
  margin:20px 0 6px;padding:14px 16px;background:rgba(122,162,255,.06);
  border:1px solid rgba(122,162,255,.16);border-radius:12px;
  font-size:14px;color:#c8d2e6;
}

.person{margin-top:30px;padding-top:26px;border-top:1px solid var(--line)}
.person:first-of-type{border-top:none;padding-top:6px}
.person-head{display:flex;align-items:center;gap:9px;margin-bottom:14px}
.bar{width:3px;height:17px;border-radius:2px}
.person-head h2{font-size:16.5px;font-weight:650;letter-spacing:-.01em;color:#fff}
.person .body p{margin:10px 0;color:var(--ink2)}
.person .body ul{margin:10px 0 10px 4px;padding-left:16px}
.person .body li{margin:7px 0;color:var(--ink2)}
.person .body li::marker{color:#4d5668}
.person .body blockquote{
  margin:14px 0;padding:13px 16px;border-left:3px solid var(--pc,#3a4152);
  background:linear-gradient(90deg,rgba(255,255,255,.07),rgba(255,255,255,.035));
  border-radius:0 10px 10px 0;color:#f2f5fb;
  font-size:14.8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.03);
}
.person .body blockquote p{margin:0;color:#f2f5fb}
.person .body h3{font-size:14px;font-weight:650;margin:18px 0 6px;color:var(--ink)}
.person .body code{
  background:rgba(255,255,255,.07);padding:1px 5px;border-radius:5px;
  font-size:12.5px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#dbe3f5;
}
.person .body hr{border:none;border-top:1px solid var(--line);margin:18px 0}

/* ---------- 上下篇 ---------- */
.pager{display:flex;gap:12px;margin-top:26px}
.pager a{
  flex:1;background:var(--panel);border:1px solid var(--line);border-radius:12px;
  padding:14px 16px;font-size:13px;color:var(--ink2);
  box-shadow:var(--shadow);transition:border-color .16s, background .16s;
}
.pager a:hover{border-color:rgba(122,162,255,.35);background:var(--panel2);text-decoration:none}
.pager .k{display:block;font-size:11px;color:var(--muted);margin-bottom:4px}

footer{margin-top:44px;text-align:center;font-size:12px;color:#5f6675}

@media (max-width:600px){
  .wrap{padding:0 16px 60px}
  .hero{padding:36px 0 20px}
  .hero h1{font-size:25px}
  .article{padding:24px 20px}
  .article h1{font-size:22px}
  .row .who{min-width:52px}
}

/* 窄屏顶栏：副标题会让日期被挤到第二行，退到 480px 以下直接收起 */
.brand{white-space:nowrap}
.count{white-space:nowrap}
@media (max-width:480px){
  .brand span{display:none}
  .brand{font-size:14px}
  .count{font-size:11.5px}
  .topbar .inner{gap:8px;padding:12px 16px}
}
"""


# ---------------------------------------------------------------- 访问统计
# 51LA v6。站点号只属于 brief.baobai.dpdns.org，别和猫咪站（3RikO3VYUn4JGtch）、
# 桐学馆（3RgSMPLJV2CNL33p）混用，否则三个站的数据会搅在一起。
#
# 为什么必须静态写进 <head>：51la 后台的「安装检测」是服务端抓 HTML 源码做
# 字符串匹配，动态注入的 <script id="LA_COLLECT"> 在源码里不存在，后台会一直
# 标红「未检测到代码」（2026-11-04 在猫咪站上踩过）。
LA_ID = "3RinvHjJ4TLb1Tpu"
LA_SNIPPET = (
    '<script charset="UTF-8" id="LA_COLLECT" src="//sdk.51.la/js-sdk-pro.min.js"></script>\n'
    "<script>LA.init({id:\"%s\",ck:\"%s\",autoTrack:true,hashMode:true})</script>" % (LA_ID, LA_ID)
)


# ---------------------------------------------------------------- 页面
def page(title, body, desc=""):
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<style>{css}</style>
{la}
</head>
<body>
{body}
</body>
</html>
""".format(title=esc(title), desc=esc(desc), css=CSS, body=body, la=LA_SNIPPET)


def mini_date(date: str):
    try:
        d = datetime.strptime(date, "%Y-%m-%d")
        return "%d.%02d" % (d.month, d.day)
    except Exception:
        return date


def build_index(items):
    cards = []
    for it in items:
        rows = []
        for p in it["people"]:
            if not p["quote"]:
                continue
            rows.append(
                '<div class="row"><span class="dot" style="background:%s;box-shadow:0 0 8px %s"></span>'
                '<span class="who" style="color:%s">%s</span>'
                '<span class="txt">%s</span></div>'
                % (p["color"], p["color"], p["color"], esc(p["label"]), inline(p["quote"][:120]))
            )
        summary = (
            '<div class="card-summary">%s</div>' % inline(it["summary"])
            if it["summary"] else ""
        )
        cards.append(
            '<a class="card" href="daily/%s.html" data-q="%s">'
            '<div class="card-head"><span class="card-date">%s</span>'
            '<span class="card-week">%s</span></div>%s'
            '<div class="rows">%s</div></a>'
            % (
                it["date"],
                esc((it["summary"] + " " + " ".join(p["quote"] for p in it["people"])).lower()),
                mini_date(it["date"]),
                esc(it["week"]),
                summary,
                "".join(rows),
            )
        )

    # 关注对象以“实际出现的人”为准，出现顺序取最新一期；没有数据时退回 FOCUS
    seen = []
    for it in items:
        for p in it["people"]:
            if p["label"] not in seen:
                seen.append(p["label"])
    labels = seen or [short_label(n) for n in FOCUS]
    brand_sub = roster_sub(labels)
    # 名单变长后不能整串塞进 hero：>6 人时列前 5 位再报总数，否则一行撑爆
    if len(labels) <= 6:
        hero_names = "、".join(labels)
    else:
        hero_names = "、".join(labels[:5]) + " 等 %d 人" % len(labels)

    body = """<div class="topbar"><div class="inner">
  <div class="brand">每日社交媒体纪要<span>%s</span></div>
  <div class="spacer"></div><div class="count">%d 期</div>
</div></div>
<div class="wrap">
  <div class="hero">
    <h1>每日社交媒体纪要</h1>
    <p>聚合 %s的公开言论（以 X 为主），按日归档，只保留观点与出处。</p>
  </div>
  <div class="search">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
      <circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path>
    </svg>
    <input id="q" type="search" placeholder="搜索日期、人物或关键词…" autocomplete="off">
  </div>
  <div class="list" id="list">%s</div>
  <div id="empty" style="display:none;text-align:center;color:#8b909d;font-size:13px;padding:40px 0">
    没有匹配的纪要
  </div>
  <footer>共 %d 期 · 最后更新 %s</footer>
</div>
<script>
(function(){
  var q=document.getElementById('q'),
      cards=[].slice.call(document.querySelectorAll('.card')),
      empty=document.getElementById('empty');
  q.addEventListener('input',function(){
    var v=q.value.trim().toLowerCase(), n=0;
    cards.forEach(function(c){
      var hit=!v||(c.dataset.q||'').indexOf(v)>-1||c.textContent.toLowerCase().indexOf(v)>-1;
      c.style.display=hit?'':'none'; if(hit)n++;
    });
    empty.style.display=n?'none':'block';
  });
})();
</script>""" % (brand_sub, len(items), hero_names, "".join(cards), len(items), datetime.now().strftime("%Y-%m-%d %H:%M"))
    return page("每日社交媒体纪要", body, " / ".join(labels) + " 每日社交媒体言论纪要")


def build_detail(it, prev_it, next_it):
    parts = []
    for p in it["people"]:
        parts.append(
            '<section class="person" style="--pc:%s">'
            '<div class="person-head"><span class="bar" style="background:%s;box-shadow:0 0 12px %s"></span>'
            '<h2>%s</h2></div>'
            '<div class="body">%s</div></section>'
            % (p["color"], p["color"], p["color"], esc(p["title"]), p["html"])
        )

    pager = ""
    if prev_it or next_it:
        left = (
            '<a href="%s.html"><span class="k">← 更早</span>%s</a>'
            % (prev_it["date"], prev_it["date"]) if prev_it else "<span></span>"
        )
        right = (
            '<a href="%s.html" style="text-align:right"><span class="k">更新 →</span>%s</a>'
            % (next_it["date"], next_it["date"]) if next_it else "<span></span>"
        )
        pager = '<div class="pager">%s%s</div>' % (left, right)

    body = """<div class="topbar"><div class="inner">
  <div class="brand">每日社交媒体纪要<span>%s</span></div>
  <div class="spacer"></div><div class="count">%s</div>
</div></div>
<div class="wrap">
  <a class="back" href="../index.html">← 返回目录</a>
  <article class="article">
    <div class="kicker">Daily Brief</div>
    <h1>%s</h1>
    <div class="sub">%s</div>
    %s
    %s
  </article>
  %s
  <footer>生成于 %s</footer>
</div>""" % (
        esc(roster_sub([p["label"] for p in it["people"]])),
        esc(it["date"]),
        esc(it["date"]),
        esc(it["week"]),
        '<div class="lead">%s</div>' % inline(it["summary"]) if it["summary"] else "",
        "".join(parts),
        pager,
        datetime.now().strftime("%Y-%m-%d %H:%M"),
    )
    return page("%s · 每日社交媒体纪要" % it["date"], body)


# ---------------------------------------------------------------- 主流程
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="/opt/briefs")
    ap.add_argument("--out", default="/opt/site")
    args = ap.parse_args()

    src, out = Path(args.src), Path(args.out)
    if not src.is_dir():
        print("ERR: 源目录不存在: %s" % src)
        return 1

    files = sorted([p for p in src.glob("*.md") if re.match(r"^\d{4}-\d{2}-\d{2}$", p.stem)],
                   reverse=True)
    if not files:
        print("ERR: %s 下没有 YYYY-MM-DD.md 文件" % src)
        return 1

    items = [load_brief(p) for p in files]
    (out / "daily").mkdir(parents=True, exist_ok=True)

    for i, it in enumerate(items):
        prev_it = items[i + 1] if i + 1 < len(items) else None
        next_it = items[i - 1] if i > 0 else None
        (out / "daily" / ("%s.html" % it["date"])).write_text(
            build_detail(it, prev_it, next_it), encoding="utf-8")

    (out / "index.html").write_text(build_index(items), encoding="utf-8")

    total = sum(len(p.read_bytes()) for p in out.rglob("*.html"))
    print("OK  %d 期 -> %s  (%d KB)" % (len(items), out, total // 1024))
    print("    最新: %s" % items[0]["date"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
