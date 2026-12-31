#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 mhaozhang/daily_stock_analysis 的 stock-reports/ 同步报告到揽月集 stock/。

数据来源（公开仓库 raw）：
  https://raw.githubusercontent.com/mhaozhang/daily_stock_analysis/main/stock-reports/index.json
  https://raw.githubusercontent.com/mhaozhang/daily_stock_analysis/main/stock-reports/reports/report_YYYYMMDD.md

由 .github/workflows/sync-stock-reports.yml 调用。
"""
import json
import sys
import time
import urllib.request
from pathlib import Path

FORK = "mhaozhang/daily_stock_analysis"
BRANCH = "main"
RAW = "https://raw.githubusercontent.com/%s/%s/stock-reports" % (FORK, BRANCH)
STOCK = Path("stock")
REP_DIR = STOCK / "reports"


def fetch(url, timeout=30):
    req = urllib.request.Request(url, headers={
        "User-Agent": "lanyueji-stock-sync",
        "Cache-Control": "no-cache",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def main():
    try:
        raw_idx = fetch("%s/index.json?t=%d" % (RAW, int(time.time())))
    except Exception as e:
        print("读取 fork index.json 失败:", e)
        return 1
    idx = json.loads(raw_idx.decode("utf-8"))
    reports = [r for r in idx.get("reports", [])
               if isinstance(r, dict) and r.get("date") and r.get("file")]
    if not reports:
        print("fork index.json 没有报告，跳过")
        return 0

    REP_DIR.mkdir(parents=True, exist_ok=True)
    latest_date = reports[0]["date"]
    changed = []
    for r in reports:
        target = STOCK / r["file"]  # e.g. reports/report_20261230.md
        need = (not target.exists()) or (r["date"] == latest_date)
        if not need:
            continue
        try:
            data = fetch("%s/%s?t=%d" % (RAW, r["file"], int(time.time())))
        except Exception as e:
            print("下载失败", r["file"], e)
            return 1
        if (not target.exists()) or target.read_bytes() != data:
            target.write_bytes(data)
            changed.append(r["file"])
            print("拉取", r["file"], len(data), "B")

    keep = {Path(r["file"]).name for r in reports}
    for p in REP_DIR.iterdir():
        if p.is_file() and p.name not in keep:
            p.unlink()
            print("清理索引外旧报告", p.name)

    local_idx = {
        "updated": idx.get("updated", ""),
        "reports": [r for r in reports if (STOCK / r["file"]).exists()],
    }
    out = json.dumps(local_idx, ensure_ascii=False, indent=2) + "\n"
    idx_path = STOCK / "index.json"
    if (not idx_path.exists()) or idx_path.read_text(encoding="utf-8") != out:
        idx_path.write_text(out, encoding="utf-8")
        changed.append("index.json")
        print("写入 stock/index.json")

    print("同步完成：%d 份报告，更新 %d 个文件" % (len(local_idx["reports"]), len(changed)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
