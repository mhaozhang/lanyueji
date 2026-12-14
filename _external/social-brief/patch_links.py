#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""给 publish.py 打「多链接原文行折叠」补丁（幂等，可重复执行）。

用法：python3 patch_links.py /opt/site/publish.py
"""
import sys
from pathlib import Path

HELPER = '''SRC_LINE = re.compile(r"^(?P<indent>\\s*)(?P<kind>\u539f\u6587|\u6765\u6e90)\\s*[\uff1a:]\\s*(?P<rest>.*)$")
SRC_URL = re.compile(r"<?(https?://[^\\s<>\u3001\uff0c,\uff1b;\uff09)]+)>?")


def fold_source_lines(body: str) -> str:
    """\u628a\u300c\u539f\u6587\uff1a<\u4e00\u6761\u6216\u591a\u6761 URL>\u300d\u6574\u884c\u6298\u53e0\u6210\u53ef\u70b9\u51fb\u6587\u5b57\u3002

    \u591a\u4eba\u591a\u5e16\u3001\u6216\u540c\u4e00\u884c\u8d34\u4e86\u4e24\u4e09\u4e2a\u94fe\u63a5\u65f6\uff0c\u9010\u6761\u6298\u53e0\u6210\u300c\u67e5\u770b\u539f\u5e16 1/2/3 \u2197\u300d\uff0c
    \u907f\u514d\u957f URL \u88f8\u9732\u6491\u7834\u7248\u9762\uff08\u7a84\u5c4f\u5c24\u5176\u660e\u663e\uff09\u3002\u884c\u5185\u5982\u6709\u975e\u94fe\u63a5\u8bf4\u660e\u6587\u5b57\uff08\u5982
    \u300c\u6765\u6e90\uff1aNVIDIA \u8d22\u62a5\u7535\u8bdd\u4f1a\u300d\uff09\u4f1a\u539f\u6837\u4fdd\u7559\u5728\u94fe\u63a5\u524d\u9762\u3002
    """
    out = []
    for line in body.split("\\n"):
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
        note = re.sub(r"[\\s\u3001\uff0c,\uff1b;\u00b7]+", " ", note).strip(" :\uff1a-\u2014")
        label = "\u67e5\u770b\u539f\u5e16" if m.group("kind") == "\u539f\u6587" else "\u67e5\u770b\u539f\u6587"
        if len(urls) == 1:
            links = "[%s \u2197](%s)" % (label, urls[0])
        else:
            links = " \u00b7 ".join(
                "[%s %d \u2197](%s)" % (label, i, u) for i, u in enumerate(urls, 1)
            )
        tail = ("%s " % note) if note else ""
        out.append("%s%s\uff1a%s%s" % (m.group("indent"), m.group("kind"), tail, links))
    return "\\n".join(out)


'''

OLD_BLOCK = '''    # \u300c\u539f\u6587\uff1ahttps://\u2026\u300d\u7edf\u4e00\u6e32\u67d3\u6210\u300c\u539f\u6587\uff1a\u67e5\u770b\u539f\u5e16 \u2197\u300d\uff0c\u907f\u514d\u957f URL \u6491\u7834\u7248\u9762
    body = re.sub(
        r"\u539f\u6587[\uff1a:]\\s*<?(https?://[^\\s>]+)>?",
        r"\u539f\u6587\uff1a[\u67e5\u770b\u539f\u5e16 \u2197](\\1)",
        body,
    )
    # \u300c\u6765\u6e90\uff1a\u2026\u300d\u7528\u4e8e\u975e X \u51fa\u5904\uff08\u5982\u8d22\u62a5\u7535\u8bdd\u4f1a/\u8bbf\u8c08\uff09\uff1b\u5e26\u94fe\u63a5\u65f6\u540c\u6837\u6298\u53e0
    body = re.sub(
        r"\u6765\u6e90[\uff1a:]\\s*<?(https?://[^\\s>]+)>?",
        r"\u6765\u6e90\uff1a[\u67e5\u770b\u539f\u6587 \u2197](\\1)",
        body,
    )'''

NEW_BLOCK = '''    body = fold_source_lines(body)'''

OLD_BARE = '''    # \u88f8\u94fe\u63a5
    s = re.sub(
        r"(?<![\\"'>=])(https?://[^\\s<]+)",
        r'<a href="\\1" target="_blank" rel="noopener">\\1</a>',
        s,
    )'''

NEW_BARE = '''    # \u88f8\u94fe\u63a5\uff1a\u957f URL \u4e0d\u4ee5\u539f\u6587\u793a\u4eba\uff0c\u907f\u514d\u6491\u7834\u7248\u9762
    def _bare(m):
        u = m.group(1)
        text = u if len(u) <= 42 else "\u94fe\u63a5 \u2197"
        return '<a href="%s" target="_blank" rel="noopener">%s</a>' % (u, text)

    s = re.sub(r"(?<![\\"'>=])(https?://[^\\s<]+)", _bare, s)'''

ANCHOR = 'def load_brief(path: Path):'


def main():
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "/opt/site/publish.py")
    s = path.read_text(encoding="utf-8")

    if "fold_source_lines" in s and NEW_BARE.strip()[:20] in s:
        print("already patched")
        return 0

    if OLD_BLOCK not in s:
        print("ANCHOR MISSING: \u539f\u6587/\u6765\u6e90 \u6298\u53e0\u6bb5\u672a\u627e\u5230")
        return 1
    if OLD_BARE not in s:
        print("ANCHOR MISSING: \u88f8\u94fe\u63a5\u515c\u5e95\u6bb5\u672a\u627e\u5230")
        return 1
    if ANCHOR not in s:
        print("ANCHOR MISSING: load_brief \u672a\u627e\u5230")
        return 1

    s = s.replace(OLD_BLOCK, NEW_BLOCK, 1)
    s = s.replace(OLD_BARE, NEW_BARE, 1)
    s = s.replace(ANCHOR, HELPER + ANCHOR, 1)

    compile(s, str(path), "exec")
    path.write_text(s, encoding="utf-8")
    print("patched ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
