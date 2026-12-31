#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把揽月集 stock/ 目录同步到 LXI 镜像 moonlight.lxi.be（FTPS）。

由 .github/workflows/sync-stock-reports.yml 在 GitHub 提交之后调用（先 GitHub 后镜像）。
需要的环境变量：LXI_FTP_PASS（GitHub Actions secret）；其余有默认值。
"""
import ftplib
import os
import ssl
import sys
from io import BytesIO
from pathlib import Path

HOST = os.environ.get("LXI_FTP_HOST") or "panel.lxi.be"
PORT = int(os.environ.get("LXI_FTP_PORT") or "2121")
USER = os.environ.get("LXI_FTP_USER") or "moonlight"
PASS = os.environ.get("LXI_FTP_PASS") or ""
BASE = "public_html/stock"
SRC = Path("stock")


def ensure(ftp, path):
    cur = ""
    for part in path.split("/"):
        cur = part if not cur else cur + "/" + part
        try:
            ftp.mkd(cur)
        except ftplib.error_perm:
            pass


def remote_sizes(ftp, path):
    out = {}
    try:
        for name in ftp.nlst(path):
            base = name.rsplit("/", 1)[-1]
            if not base or base in (".", ".."):
                continue
            try:
                out[base] = ftp.size(path + "/" + base)
            except Exception:
                out[base] = -1
    except ftplib.error_perm:
        pass
    return out


def main():
    if not PASS:
        print("::error::缺少 LXI_FTP_PASS secret，无法同步 LXI 镜像")
        return 1
    idx = SRC / "index.json"
    if not idx.is_file():
        print("stock/index.json 不存在，跳过")
        return 0

    files = [("index.json", idx)]
    rep_dir = SRC / "reports"
    if rep_dir.is_dir():
        for p in sorted(rep_dir.glob("*.md")):
            files.append(("reports/" + p.name, p))

    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    ftp = ftplib.FTP_TLS(context=ctx, timeout=60)
    try:
        ftp.connect(HOST, PORT)
        ftp.login(USER, PASS)
        ftp.prot_p()
        ftp.set_pasv(True)
        ensure(ftp, BASE)
        ensure(ftp, BASE + "/reports")
        remote_rep = remote_sizes(ftp, BASE + "/reports")

        up = fail = 0
        for rel, p in files:
            data = p.read_bytes()
            if rel != "index.json" and remote_rep.get(p.name) == len(data):
                continue
            try:
                ftp.storbinary("STOR " + BASE + "/" + rel, BytesIO(data), blocksize=8192)
                got = ftp.size(BASE + "/" + rel)
                ok = (got == len(data))
                up += 1
                if not ok:
                    fail += 1
                print("%s %s/%s %dB -> %s" % ("OK" if ok else "SIZE_MISMATCH",
                                              BASE, rel, len(data), got))
            except Exception as e:
                fail += 1
                print("FAIL", rel, str(e)[:150])
        print("LXI 镜像同步：上传 %d 个，失败 %d 个（本地 %d 个文件）" % (up, fail, len(files)))
        return 0 if fail == 0 else 1
    except Exception as e:
        print("::error::LXI FTP 同步失败：%s" % str(e)[:200])
        return 1
    finally:
        try:
            ftp.quit()
        except Exception:
            pass


if __name__ == "__main__":
    sys.exit(main())
